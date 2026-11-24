import React from 'react';

export interface SpeakerGrilleProps {
  /** Number of aperture rows (default 6) */
  rows?: number;
  /** Number of aperture columns (default 16) */
  cols?: number;
  /** Diameter of aperture dots in px (default 4) */
  dotSize?: number;
  /** Spacing between aperture dots in px (default 6) */
  gap?: number;
  className?: string;
}

export const SpeakerGrille: React.FC<SpeakerGrilleProps> = ({
  rows = 6,
  cols = 16,
  dotSize = 4,
  gap = 6,
  className = '',
}) => {
  const safeRows = Math.max(1, rows);
  const safeCols = Math.max(1, cols);
  const totalDots = safeRows * safeCols;

  return (
    <div
      role="presentation"
      aria-hidden="true"
      className={`inline-grid select-none p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] shadow-inner ${className}`}
      style={{
        gridTemplateColumns: `repeat(${safeCols}, ${dotSize}px)`,
        gridTemplateRows: `repeat(${safeRows}, ${dotSize}px)`,
        gap: `${gap}px`,
      }}
    >
      {Array.from({ length: totalDots }, (_, i) => (
        <div
          key={i}
          className="rounded-full bg-black/50 shadow-[inset_0_1px_2px_rgba(0,0,0,0.7)] border border-white/10"
          style={{ width: `${dotSize}px`, height: `${dotSize}px` }}
        />
      ))}
    </div>
  );
};
