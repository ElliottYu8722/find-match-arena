import React from 'react';
import type { GameItem, PlacedItem } from '../types/game';
import { ItemVisual } from './ItemVisual';

interface CircleArenaProps {
  placedItems: PlacedItem[];
  itemMap: Map<string, GameItem>;
  curtainOpen: boolean;
  matchedItemId: string | null;
  wrongItemId: string | null;
  opponentTappedItemId: string | null;
  winnerIsMe: boolean | null;
  interactive: boolean;
  roundNumber: number;
  onSelectItem: (itemId: string) => void;
}

export const CircleArena: React.FC<CircleArenaProps> = ({
  placedItems,
  itemMap,
  curtainOpen,
  matchedItemId,
  wrongItemId,
  opponentTappedItemId,
  winnerIsMe,
  interactive,
  roundNumber,
  onSelectItem,
}) => {
  return (
    <div className={`circle-arena ${matchedItemId ? 'circle-arena-matched' : ''}`}>
      {/* Placed objects inside the large white circle */}
      <div className="circle-items-layer">
        {placedItems.map((placed) => {
          const item = itemMap.get(placed.itemId);
          if (!item) return null;

          const isMatched = matchedItemId === placed.itemId;
          const isWrong = wrongItemId === placed.itemId;
          const isOpponentMiss =
            opponentTappedItemId === placed.itemId && !isMatched;

          // Map normalized [-1, 1] to percentage [0%, 100%]
          const leftPct = 50 + placed.x * 50;
          const topPct = 50 + placed.y * 50;
          const sizePct = placed.size * 100;

          return (
            <button
              key={`${roundNumber}-${placed.itemId}`}
              type="button"
              disabled={!interactive || !curtainOpen || Boolean(matchedItemId)}
              onPointerDown={(e) => {
                e.preventDefault();
                if (interactive && curtainOpen && !matchedItemId) {
                  onSelectItem(placed.itemId);
                }
              }}
              className={[
                'arena-item-btn',
                interactive ? 'arena-item-interactive' : 'arena-item-passive',
                isMatched ? 'arena-item-matched' : '',
                isMatched && winnerIsMe === true ? 'arena-item-matched-me' : '',
                isMatched && winnerIsMe === false ? 'arena-item-matched-opp' : '',
                isWrong ? 'arena-item-wrong' : '',
                isOpponentMiss ? 'arena-item-opp-miss' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: `${sizePct}%`,
                height: `${sizePct}%`,
                ['--item-rot' as string]: `${placed.rotation}deg`,
              }}
              aria-label={item.name}
            >
              <ItemVisual item={item} />
              {isMatched && (
                <span className="matched-pop-badge">
                  {winnerIsMe === true ? '+1' : winnerIsMe === false ? '對方 +1' : 'MATCH'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Center-outward Curtain (遮布：先遮著，由中間往兩邊拉開揭曉) */}
      <div
        className={`curtain-overlay ${curtainOpen ? 'curtain-open' : 'curtain-closed'}`}
        aria-hidden={curtainOpen}
      >
        <div className="curtain-half curtain-left">
          <div className="curtain-pleats" />
          <div className="curtain-gold-trim curtain-trim-right" />
        </div>
        <div className="curtain-half curtain-right">
          <div className="curtain-pleats" />
          <div className="curtain-gold-trim curtain-trim-left" />
        </div>
        {!curtainOpen && (
          <div className="curtain-center-emblem">
            <span>第 {roundNumber} 題</span>
          </div>
        )}
      </div>
    </div>
  );
};
