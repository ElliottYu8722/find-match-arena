import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  XCircle,
} from 'lucide-react';
import type {
  ClockSyncMetrics,
  GameItem,
  PlayerProfile,
  RoomState,
  RoundData,
} from '../types/game';
import { clockSync } from '../services/clockSync';
import { CircleArena } from './CircleArena';
import {
  isSoundMuted,
  playCurtainRevealSound,
  playMatchSound,
  playMissSound,
  playVictorySound,
  setSoundMuted,
} from '../utils/sound';

interface GameViewProps {
  room: RoomState;
  profile: PlayerProfile;
  itemMap: Map<string, GameItem>;
  clockMetrics: ClockSyncMetrics;
  isSolo: boolean;
  onTapItem: (roundIndex: number, itemId: string, matchItemId: string) => void;
  onRematch: () => void;
  onLeave: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  room,
  profile,
  itemMap,
  clockMetrics,
  isSolo,
  onTapItem,
  onRematch,
  onLeave,
}) => {
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [wrongItemId, setWrongItemId] = useState<string | null>(null);
  const [muted, setMuted] = useState(isSoundMuted());
  const [oppFlash, setOppFlash] = useState<'hit' | 'miss' | null>(null);

  const lastRevealedRoundRef = useRef<number>(-1);
  const lastWonRoundRef = useRef<number>(-1);
  const lastOppAttemptSeqRef = useRef<number>(-1);
  const victoryPlayedRef = useRef<boolean>(false);

  const roundIndex = room.currentRound ?? 0;
  const currentRound: RoundData | undefined = room.rounds?.[String(roundIndex)];

  const me = room.players?.[profile.uid];
  const opponent = useMemo(() => {
    const all = Object.values(room.players || {});
    return all.find((p) => p.uid !== profile.uid) ?? null;
  }, [room.players, profile.uid]);

  const oppAttempt = opponent ? currentRound?.attempts?.[opponent.uid] : undefined;

  // Synchronized curtain open timer anchored to Firebase server clock!
  useEffect(() => {
    if (!currentRound) {
      setCurtainOpen(false);
      return;
    }

    // Close curtain immediately when entering a new round
    setCurtainOpen(false);
    setWrongItemId(null);
    setOppFlash(null);

    let rafId = 0;
    const checkReveal = () => {
      const syncedNow = clockSync.getSyncedNow();
      if (syncedNow >= currentRound.revealAt) {
        setCurtainOpen(true);
        if (lastRevealedRoundRef.current !== currentRound.roundIndex) {
          lastRevealedRoundRef.current = currentRound.roundIndex;
          playCurtainRevealSound();
        }
        return;
      }
      rafId = requestAnimationFrame(checkReveal);
    };

    rafId = requestAnimationFrame(checkReveal);
    return () => cancelAnimationFrame(rafId);
  }, [currentRound?.roundIndex, currentRound?.revealAt]);

  // Play match sound & opponent feedback when winnerUid arrives
  useEffect(() => {
    if (!currentRound?.winnerUid) return;
    if (lastWonRoundRef.current === currentRound.roundIndex) return;
    lastWonRoundRef.current = currentRound.roundIndex;

    const iWon = currentRound.winnerUid === profile.uid;
    playMatchSound(iWon);
    if (!iWon) {
      setOppFlash('hit');
    }
  }, [currentRound?.winnerUid, currentRound?.roundIndex, profile.uid]);

  // Real-time opponent attempt feedback (miss indicator)
  useEffect(() => {
    if (!oppAttempt) return;
    if (lastOppAttemptSeqRef.current === oppAttempt.seq) return;
    lastOppAttemptSeqRef.current = oppAttempt.seq;
    if (!oppAttempt.correct) {
      setOppFlash('miss');
      const t = window.setTimeout(() => setOppFlash(null), 650);
      return () => clearTimeout(t);
    }
  }, [oppAttempt]);

  // Victory sound when match finishes
  useEffect(() => {
    if (room.status === 'finished' && !victoryPlayedRef.current) {
      victoryPlayedRef.current = true;
      playVictorySound();
    } else if (room.status === 'playing') {
      victoryPlayedRef.current = false;
    }
  }, [room.status]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const handleSelectItem = (itemId: string) => {
    if (!currentRound || currentRound.winnerUid || !curtainOpen) return;
    if (itemId !== currentRound.matchItemId) {
      playMissSound();
      setWrongItemId(itemId);
      window.setTimeout(() => setWrongItemId(null), 320);
    }
    onTapItem(currentRound.roundIndex, itemId, currentRound.matchItemId);
  };

  const matchedItemId = currentRound?.winnerUid ? currentRound.matchItemId : null;
  const winnerIsMe = currentRound?.winnerUid
    ? currentRound.winnerUid === profile.uid
    : null;

  const myScore = me?.score ?? 0;
  const oppScore = opponent?.score ?? 0;
  const pingDisplay = isSolo
    ? 'LOCAL'
    : clockMetrics.oneWayPingMs > 0
      ? `${clockMetrics.oneWayPingMs}ms`
      : '...';

  const isHost = room.hostUid === profile.uid;

  return (
    <div className="game-shell">
      {/* TOP HALF: Opponent Screen + Large White Circle */}
      <section className="arena-half arena-half-top">
        <div className="player-strip player-strip-top">
          <div className="player-pill">
            <span className="player-role-tag opp">對手</span>
            <strong className="player-name">
              {opponent ? opponent.nickname : isSolo ? '極速練習模式' : '等待對手...'}
            </strong>
            {oppFlash === 'hit' && (
              <span className="live-status-badge badge-hit">
                <CheckCircle2 size={13} /> 選中！+1
              </span>
            )}
            {oppFlash === 'miss' && (
              <span className="live-status-badge badge-miss">
                <XCircle size={13} /> 選錯
              </span>
            )}
          </div>
          <div className="score-pill score-pill-opp">{oppScore}</div>
        </div>

        <div className="circle-stage">
          <CircleArena
            placedItems={currentRound?.topItems ?? []}
            itemMap={itemMap}
            curtainOpen={curtainOpen}
            matchedItemId={matchedItemId}
            wrongItemId={null}
            opponentTappedItemId={oppAttempt && !oppAttempt.correct ? oppAttempt.itemId : null}
            winnerIsMe={winnerIsMe}
            interactive={false}
            roundNumber={roundIndex + 1}
            onSelectItem={handleSelectItem}
          />
        </div>
      </section>

      {/* CENTER HUD BAR (between top & bottom halves — never at the bottom!) */}
      <div className="center-hud">
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onLeave}
          aria-label="離開房間"
        >
          <LogOut size={15} />
        </button>

        <div className="hud-round-badge">
          搶 <strong>{room.targetScore ?? 10}</strong> 分 · 第 {roundIndex + 1} 題
        </div>

        <div
          className={`hud-ping-badge ${
            !isSolo && clockMetrics.oneWayPingMs > 0 && clockMetrics.oneWayPingMs <= 25
              ? 'ping-ultra'
              : ''
          }`}
          title={`Firebase 時鐘校正偏移: ${clockMetrics.serverOffsetMs}ms | RTT: ${clockMetrics.rttMs}ms`}
        >
          <Wifi size={12} />
          <span>{pingDisplay}</span>
        </div>

        <button
          type="button"
          className="hud-icon-btn"
          onClick={handleToggleMute}
          aria-label={muted ? '開啟音效' : '靜音'}
        >
          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
      </div>

      {/* BOTTOM HALF: Player Screen + Large White Circle + Bottom Safe-Guard Buffer */}
      <section className="arena-half arena-half-bottom">
        <div className="circle-stage">
          <CircleArena
            placedItems={currentRound?.bottomItems ?? []}
            itemMap={itemMap}
            curtainOpen={curtainOpen}
            matchedItemId={matchedItemId}
            wrongItemId={wrongItemId}
            opponentTappedItemId={null}
            winnerIsMe={winnerIsMe}
            interactive={true}
            roundNumber={roundIndex + 1}
            onSelectItem={handleSelectItem}
          />
        </div>

        <div className="player-strip player-strip-bottom">
          <div className="player-pill">
            <span className="player-role-tag me">我方</span>
            <strong className="player-name">{me?.nickname ?? profile.nickname}</strong>
            {winnerIsMe === true && (
              <span className="live-status-badge badge-me-hit">
                <CheckCircle2 size={13} /> 命中！+1
              </span>
            )}
          </div>
          <div className="score-pill score-pill-me">{myScore}</div>
        </div>

        {/* Dedicated non-interactive safe-guard spacer so mobile browser toolbar is NEVER accidentally tapped */}
        <div className="bottom-toolbar-guard" aria-hidden="true" />
      </section>

      {/* MATCH FINISHED OVERLAY */}
      {room.status === 'finished' && (
        <div className="result-overlay">
          <div className="result-card">
            <div className="result-trophy">
              <Trophy size={42} />
            </div>
            <h2>
              {isSolo
                ? `搶 ${room.targetScore ?? 10} 分練習完成！`
                : myScore > oppScore
                  ? '你率先搶 10 獲勝！'
                  : myScore < oppScore
                    ? '對手先達 10 分！下次贏回來'
                    : '平手！旗鼓相當'}
            </h2>
            <div className="result-scores">
              <div className="result-score-box me">
                <span>{me?.nickname ?? profile.nickname}</span>
                <strong>{myScore}</strong>
              </div>
              <span className="result-vs">VS</span>
              <div className="result-score-box opp">
                <span>{opponent?.nickname ?? (isSolo ? '目標分數' : '對手')}</span>
                <strong>{isSolo ? room.targetScore ?? 10 : oppScore}</strong>
              </div>
            </div>

            <div className="result-actions">
              {(isHost || isSolo) && (
                <button type="button" className="btn-primary btn-full" onClick={onRematch}>
                  <RotateCcw size={17} /> 再來一局（搶 {room.targetScore ?? 10} 分）
                </button>
              )}
              {!isHost && !isSolo && (
                <p className="hint-text">等待房主開始下一局，或返回大廳</p>
              )}
              <button type="button" className="btn-secondary btn-full" onClick={onLeave}>
                返回大廳
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
