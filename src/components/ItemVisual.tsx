import React from 'react';
import type { GameItem } from '../types/game';

interface ItemVisualProps {
  item: GameItem;
  className?: string;
}

export const ItemVisual: React.FC<ItemVisualProps> = React.memo(({ item, className }) => {
  if (item.imageDataUrl) {
    return (
      <img
        src={item.imageDataUrl}
        alt={item.name}
        draggable={false}
        className={className}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
          userSelect: 'none',
          filter: 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.18))',
        }}
      />
    );
  }

  return (
    <div
      className={className}
      aria-label={item.name}
      style={{
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        userSelect: 'none',
        filter: 'drop-shadow(0 2px 2px rgba(15, 23, 42, 0.14))',
      }}
      dangerouslySetInnerHTML={{ __html: item.svg || '' }}
    />
  );
});
