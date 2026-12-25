import { describe, expect, it } from 'vitest';
import { BUILT_IN_ITEMS } from '../data/builtInItems';
import {
  formatBackupCode,
  generateBackupCode,
  generateFriendCode,
  generateRoundData,
} from './gameLogic';

describe('Find Match core game logic', () => {
  it('provides exactly 30 distinct built-in items across diverse categories', () => {
    expect(BUILT_IN_ITEMS.length).toBe(30);
    const ids = new Set(BUILT_IN_ITEMS.map((i) => i.id));
    expect(ids.size).toBe(30);

    const categories = new Set(BUILT_IN_ITEMS.map((i) => i.category));
    expect(categories.has('furniture')).toBe(true);
    expect(categories.has('animal')).toBe(true);
    expect(categories.has('planet')).toBe(true);
    expect(categories.has('bacteria')).toBe(true);
    expect(categories.has('vehicle')).toBe(true);
  });

  it('generates rounds with 19 distinct items (10 top, 10 bottom, exactly 1 shared match)', () => {
    for (let r = 0; r < 20; r++) {
      const round = generateRoundData(BUILT_IN_ITEMS, r, Date.now() + 800);
      expect(round.topItems.length).toBe(10);
      expect(round.bottomItems.length).toBe(10);

      const topIds = new Set(round.topItems.map((i) => i.itemId));
      const bottomIds = new Set(round.bottomItems.map((i) => i.itemId));
      expect(topIds.size).toBe(10);
      expect(bottomIds.size).toBe(10);

      const intersection = [...topIds].filter((id) => bottomIds.has(id));
      expect(intersection).toEqual([round.matchItemId]);

      const union = new Set([...topIds, ...bottomIds]);
      expect(union.size).toBe(19);
    }
  });

  it('places all 10 items inside each white circle with varied big/small sizes and zero overlap', () => {
    for (let trial = 0; trial < 30; trial++) {
      const round = generateRoundData(BUILT_IN_ITEMS, trial, Date.now());
      for (const circle of [round.topItems, round.bottomItems]) {
        const sizes = circle.map((i) => i.size);
        const maxSize = Math.max(...sizes);
        const minSize = Math.min(...sizes);
        expect(minSize).toBeGreaterThanOrEqual(0.145);
        expect(maxSize).toBeGreaterThanOrEqual(0.28);
        expect(maxSize / minSize).toBeGreaterThanOrEqual(1.55);

        for (let i = 0; i < circle.length; i++) {
          const a = circle[i];
          const distFromCenter = Math.hypot(a.x, a.y);
          expect(distFromCenter + a.size).toBeLessThanOrEqual(1.0);

          for (let j = i + 1; j < circle.length; j++) {
            const b = circle[j];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            expect(dist).toBeGreaterThanOrEqual(a.size + b.size - 0.005);
          }
        }
      }
    }
  });

  it('generates valid 6-char friend codes and 8-char backup codes', () => {
    const fc = generateFriendCode();
    const bc = generateBackupCode();
    expect(fc).toMatch(/^[A-Z2-9]{6}$/);
    expect(bc).toMatch(/^[A-Z2-9]{8}$/);
    expect(formatBackupCode(bc)).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });

  it('includes custom items in custom-mode rounds', () => {
    const customItem = {
      id: 'custom_test_1',
      name: '自訂貼圖',
      category: 'custom' as const,
      imageDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      isCustom: true,
    };
    const pool = [...BUILT_IN_ITEMS, customItem];
    const round = generateRoundData(pool, 0, Date.now(), [customItem.id]);
    const allIds = new Set([
      ...round.topItems.map((i) => i.itemId),
      ...round.bottomItems.map((i) => i.itemId),
    ]);
    expect(allIds.has(customItem.id)).toBe(true);
  });
});
