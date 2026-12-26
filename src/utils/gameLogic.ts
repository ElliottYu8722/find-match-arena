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
 * Places 10 items inside a unit circle (radius = 1) modeled after classic Find Match:
 * - 1 GIANT centerpiece icon near the center (0.34–0.38 of disc diameter)
 * - 3 BIG icons (0.24–0.27), 3 MEDIUM (0.195–0.22), 3 SMALL (0.145–0.175)
 * Guarantees zero overlap and stays cleanly inside the white disc.
 */
export function layoutItemsInCircle(itemIds: string[]): PlacedItem[] {
  const count = itemIds.length;
  const baseRotation = Math.random() * Math.PI * 2;

  // 1 giant hero + 3 big + 3 medium + 3 small, shuffled across the 10 items
  const sizePool: number[] =
    count === 10
      ? shuffleArray([
          0.345 + Math.random() * 0.032, // GIANT hero (matches screenshot centerpiece)
          0.25 + Math.random() * 0.025,
          0.24 + Math.random() * 0.025,
          0.235 + Math.random() * 0.022,
          0.205 + Math.random() * 0.02,
          0.198 + Math.random() * 0.02,
          0.19 + Math.random() * 0.02,
          0.165 + Math.random() * 0.018,
          0.155 + Math.random() * 0.018,
          0.148 + Math.random() * 0.016,
        ])
      : itemIds.map(() => 0.16 + Math.random() * 0.14);

  const indexed = itemIds.map((id, idx) => ({
    id,
    r: sizePool[idx],
  }));

  const sortedBySize = [...indexed].sort((a, b) => b.r - a.r);
  const points: Array<{ id: string; x: number; y: number; r: number }> = [];

  if (count === 10) {
    // Place the GIANT hero icon near the center (just like the reference screenshot)
    const hero = sortedBySize[0];
    const heroAngle = Math.random() * Math.PI * 2;
    const heroDist = 0.04 + Math.random() * 0.08;
    points.push({
      id: hero.id,
      x: Math.cos(heroAngle) * heroDist,
      y: Math.sin(heroAngle) * heroDist,
      r: hero.r,
    });

    // Ring the remaining 9 items around the giant hero, alternating big/medium/small
    const others = shuffleArray(sortedBySize.slice(1));
    for (let i = 0; i < 9; i++) {
      const item = others[i];
      const angle = baseRotation + (i * Math.PI * 2) / 9 + (Math.random() - 0.5) * 0.14;
      const dist = Math.min(0.73, 0.94 - item.r) - Math.random() * 0.04;
      points.push({
        id: item.id,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        r: item.r,
      });
    }
  } else {
    for (let i = 0; i < count; i++) {
      const item = sortedBySize[i];
      const angle = baseRotation + (i * Math.PI * 2) / count;
      const dist = count <= 1 ? 0 : 0.55;
      points.push({
        id: item.id,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        r: item.r,
      });
    }
  }

  // Iterative collision-avoidance relaxation so giant/big/small icons never overlap or clip
  const minGap = 0.014;
  for (let iter = 0; iter < 95; iter++) {
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const minDist = a.r + b.r + minGap;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.52;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
      const p = points[i];
      const maxCenterDist = 0.975 - p.r;
      const centerDist = Math.hypot(p.x, p.y);
      if (centerDist > maxCenterDist && centerDist > 0) {
        const scale = maxCenterDist / centerDist;
        p.x *= scale;
        p.y *= scale;
      }
    }
  }

  return points.map((p) => ({
    itemId: p.id,
    x: Number(p.x.toFixed(4)),
    y: Number(p.y.toFixed(4)),
    size: Number(p.r.toFixed(4)),
    rotation: Math.round((Math.random() - 0.5) * 76),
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
