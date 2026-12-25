import type { GameItem, PlacedItem, RoundData } from '../types/game';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCode(length: number): string {
  const arr = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[arr[i] % CODE_ALPHABET.length];
  }
  return out;
}

export function generateFriendCode(): string {
  return generateCode(6);
}

export function generateBackupCode(): string {
  return generateCode(8);
}

export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatBackupCode(code: string): string {
  const clean = normalizeCode(code);
  if (clean.length <= 4) return clean;
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}`;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Places 10 items inside a unit circle (radius = 1) with guaranteed non-overlapping
 * spacing so every icon is crisp, clearly tappable, and stays well within the white disc.
 * Uses a jittered 2-ring + center template (3 inner + 7 outer) with relaxation.
 */
export function layoutItemsInCircle(itemIds: string[]): PlacedItem[] {
  const count = itemIds.length;
  const baseRotation = Math.random() * Math.PI * 2;
  const points: Array<{ x: number; y: number; r: number }> = [];

  if (count === 10) {
    // 3 inner items + 7 outer items gives optimal packing density inside a circle
    const innerRingAngle = baseRotation;
    const outerRingAngle = baseRotation + Math.PI / 7;

    for (let i = 0; i < 3; i++) {
      const angle = innerRingAngle + (i * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.22;
      const dist = 0.27 + (Math.random() - 0.5) * 0.04;
      const r = 0.195 + Math.random() * 0.03; // diameter fraction
      points.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        r,
      });
    }

    for (let i = 0; i < 7; i++) {
      const angle = outerRingAngle + (i * Math.PI * 2) / 7 + (Math.random() - 0.5) * 0.14;
      const dist = 0.68 + (Math.random() - 0.5) * 0.04;
      const r = 0.185 + Math.random() * 0.032;
      points.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        r,
      });
    }
  } else {
    // General fallback for any count
    for (let i = 0; i < count; i++) {
      const angle = baseRotation + (i * Math.PI * 2) / count;
      const dist = count <= 1 ? 0 : 0.55;
      points.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        r: 0.2,
      });
    }
  }

  // Iterative collision-avoidance relaxation so circles never overlap or clip edge
  const minGap = 0.045;
  for (let iter = 0; iter < 24; iter++) {
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        // Since r is diameter fraction of full circle, radius in [-1, 1] space is r
        const minDist = a.r + b.r + minGap;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
      // Keep within white circle boundary (radius = 1, leave margin 0.06)
      const p = points[i];
      const maxCenterDist = 0.94 - p.r;
      const centerDist = Math.hypot(p.x, p.y);
      if (centerDist > maxCenterDist && centerDist > 0) {
        const scale = maxCenterDist / centerDist;
        p.x *= scale;
        p.y *= scale;
      }
    }
  }

  return itemIds.map((itemId, idx) => ({
    itemId,
    x: Number(points[idx].x.toFixed(4)),
    y: Number(points[idx].y.toFixed(4)),
    size: Number(points[idx].r.toFixed(4)),
    rotation: Math.round((Math.random() - 0.5) * 56),
  }));
}

/**
 * Generates a single Find Match round:
 * - Picks 19 distinct items from the active pool (30 built-in + custom items)
 * - 1 shared matching item placed in BOTH top and bottom circles
 * - 9 unique items for top circle + 9 unique items for bottom circle
 * - Each circle displays 10 items (19 distinct items total, 1 duplicate)
 */
export function generateRoundData(
  pool: GameItem[],
  roundIndex: number,
  revealAt: number,
  priorityItemIds: string[] = []
): RoundData {
  if (pool.length < 19) {
    throw new Error(`Item pool must contain at least 19 items, got ${pool.length}`);
  }

  // If user added custom items in custom mode, bias selection so custom items appear frequently
  const prioritySet = new Set(priorityItemIds);
  const priorityPool = shuffleArray(pool.filter((i) => prioritySet.has(i.id)));
  const regularPool = shuffleArray(pool.filter((i) => !prioritySet.has(i.id)));

  // Take up to 19 from priorityPool first, then fill remainder from regularPool
  const selected = [...priorityPool, ...regularPool].slice(0, 19);
  const shuffledSelected = shuffleArray(selected);

  const matchItem = shuffledSelected[0];
  const topUnique = shuffledSelected.slice(1, 10);
  const bottomUnique = shuffledSelected.slice(10, 19);

  const topIds = shuffleArray([matchItem.id, ...topUnique.map((i) => i.id)]);
  const bottomIds = shuffleArray([matchItem.id, ...bottomUnique.map((i) => i.id)]);

  return {
    roundIndex,
    matchItemId: matchItem.id,
    topItems: layoutItemsInCircle(topIds),
    bottomItems: layoutItemsInCircle(bottomIds),
    revealAt,
    winnerUid: null,
    wonAt: null,
    winningItemId: null,
  };
}
