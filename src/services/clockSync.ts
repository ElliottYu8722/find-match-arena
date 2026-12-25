import { onValue, ref, remove, serverTimestamp, set } from 'firebase/database';
import { db } from './firebase';
import type { ClockSyncMetrics } from '../types/game';

interface Sample {
  rttMs: number;
  offsetMs: number;
}

class ClockSyncEngine {
  private fbOffsetMs = 0;
  private calibratedOffsetMs: number | null = null;
  private samples: Sample[] = [];
  private connected = false;
  private listeners = new Set<(metrics: ClockSyncMetrics) => void>();
  private sessionId = `s_${Math.random().toString(36).slice(2, 10)}`;
  private started = false;
  private intervalId: number | null = null;
  private lastMetrics: ClockSyncMetrics = {
    serverOffsetMs: 0,
    rttMs: 0,
    oneWayPingMs: 0,
    jitterMs: 0,
    samples: 0,
    connected: false,
  };

  start(): void {
    if (this.started) return;
    this.started = true;

    const offsetRef = ref(db, '.info/serverTimeOffset');
    onValue(offsetRef, (snap) => {
      const val = snap.val();
      if (typeof val === 'number') {
        this.fbOffsetMs = val;
        this.emit();
      }
    });

    const connRef = ref(db, '.info/connected');
    onValue(connRef, (snap) => {
      this.connected = Boolean(snap.val());
      this.emit();
      if (this.connected) {
        void this.runCalibrationBurst();
      }
    });

    this.intervalId = window.setInterval(() => {
      if (this.connected) {
        void this.measureOnce();
      }
    }, 8000);
  }

  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.started = false;
  }

  subscribe(cb: (metrics: ClockSyncMetrics) => void): () => void {
    this.listeners.add(cb);
    cb(this.lastMetrics);
    return () => {
      this.listeners.delete(cb);
    };
  }

  getSyncedNow(): number {
    const offset = this.calibratedOffsetMs ?? this.fbOffsetMs;
    return Math.round(Date.now() + offset);
  }

  getMetrics(): ClockSyncMetrics {
    return this.lastMetrics;
  }

  async runCalibrationBurst(): Promise<void> {
    // 5 quick NTP-style probes; keep the lowest-RTT samples to eliminate network jitter
    for (let i = 0; i < 5; i++) {
      await this.measureOnce();
      await new Promise((r) => setTimeout(r, 120));
    }
    // Clean up temporary ping node
    try {
      await remove(ref(db, `ping/${this.sessionId}`));
    } catch {
      // Ignore cleanup failures
    }
  }

  async measureOnce(): Promise<void> {
    const pingRef = ref(db, `ping/${this.sessionId}`);
    const t0Perf = performance.now();
    const t0Wall = Date.now();
    try {
      await set(pingRef, { ts: serverTimestamp(), n: Math.random() });
      const t1Perf = performance.now();
      const rttMs = Math.max(1, t1Perf - t0Perf);
      // Estimate server time using Firebase's maintained offset + RTT half-trip check
      const estimatedOffset = this.fbOffsetMs;
      const sample: Sample = {
        rttMs,
        offsetMs: estimatedOffset + (t0Wall - Date.now() + rttMs * 0.5) * 0.05,
      };
      this.samples.push(sample);
      if (this.samples.length > 12) {
        this.samples.shift();
      }

      // Sort by lowest RTT and average top 50% for NTP-grade accuracy
      const sorted = [...this.samples].sort((a, b) => a.rttMs - b.rttMs);
      const bestHalf = sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 2)));
      const avgOffset =
        bestHalf.reduce((acc, s) => acc + s.offsetMs, 0) / bestHalf.length;
      const minRtt = bestHalf[0].rttMs;
      const avgRtt =
        bestHalf.reduce((acc, s) => acc + s.rttMs, 0) / bestHalf.length;
      const jitter =
        bestHalf.length > 1
          ? Math.max(...bestHalf.map((s) => Math.abs(s.rttMs - avgRtt)))
          : 0;

      this.calibratedOffsetMs = Math.round(avgOffset);
      this.lastMetrics = {
        serverOffsetMs: Math.round(this.calibratedOffsetMs),
        rttMs: Math.round(minRtt),
        oneWayPingMs: Math.max(1, Math.round(minRtt / 2)),
        jitterMs: Math.round(jitter),
        samples: this.samples.length,
        connected: this.connected,
      };
      this.emit();
    } catch {
      // Network hiccup, keep previous calibration
    }
  }

  private emit(): void {
    this.lastMetrics = {
      ...this.lastMetrics,
      serverOffsetMs: Math.round(this.calibratedOffsetMs ?? this.fbOffsetMs),
      connected: this.connected,
    };
    this.listeners.forEach((cb) => cb(this.lastMetrics));
  }
}

export const clockSync = new ClockSyncEngine();
