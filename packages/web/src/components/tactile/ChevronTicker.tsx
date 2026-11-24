import React from 'react';

export interface ChevronTickerProps {
  /** Glyph style */
  glyph?: 'chevron' | 'arrow' | 'blocks' | 'dots';
  /** Total number of glyphs in track (default 12) */
  count?: number;
  /** Number of highlighted active glyphs (default 4) */
  activeCount?: number;
  /** Direction of indicator stream */
  direction?: 'left' | 'right';
  /** Animate the stream pulse */
  animated?: boolean;
  className?: string;
}

const GLYPH_CHARS = {
  chevron: '▲',
  arrow: '›',
  blocks: '■',
  dots: '●',
};

export const ChevronTicker: React.FC<ChevronTickerProps> = ({
  glyph = 'chevron',
  count = 12,
  activeCount = 4,
  direction = 'right',
  animated = false,
  className = '',
}) => {
  const glyphChar = GLYPH_CHARS[glyph] || '▲';
  const safeCount = Math.max(1, count);
  const safeActive = Math.max(0, Math.min(safeCount, activeCount));

  const items = Array.from({ length: safeCount }, (_, i) => {
    // If direction is left, active items are on the left; if right, count upwards
    const isActive = direction === 'left' ? i < safeActive : i >= safeCount - safeActive;
    return { id: i, isActive };
  });

  return (
    <div
      role="status"
      aria-label={`Status Ticker: ${safeActive} of ${safeCount} active`}
      className={`inline-flex items-center space-x-1 font-mono text-xs select-none ${
        animated ? 'animate-pulse' : ''
      } ${className}`}
    >
      {items.map((item) => (
        <span
          key={item.id}
          className={`transition-colors duration-150 ${
            item.isActive
              ? 'text-[var(--accent-primary)] font-black drop-shadow-[0_0_4px_var(--accent-glow)]'
              : 'text-[var(--text-muted)] opacity-25 font-light'
          }`}
        >
          {glyphChar}
        </span>
      ))}
    </div>
  );
};
