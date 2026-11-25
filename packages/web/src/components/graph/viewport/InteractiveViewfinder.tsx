import React from 'react';
import { ViewfinderRect } from './viewport-types';

export interface InteractiveViewfinderProps {
  rect: ViewfinderRect;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  className?: string;
}

export const InteractiveViewfinder: React.FC<InteractiveViewfinderProps> = ({
  rect,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  className = '',
}) => {
  return (
    <div
      role="region"
      aria-label="Minimap Viewfinder"
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{
        position: 'absolute',
        left: `${rect.x}px`,
        top: `${rect.y}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        touchAction: 'none',
        willChange: 'transform, left, top',
      }}
      className={`cursor-grab active:cursor-grabbing border-2 border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 rounded transition-[border-color,background-color] select-none pointer-events-auto ${className}`}
    >
      {/* Corner indicators for tactile feedback */}
      <div className="absolute top-0 left-0 w-1.5 h-1.5 border-t-2 border-l-2 border-[var(--accent-primary)]" />
      <div className="absolute top-0 right-0 w-1.5 h-1.5 border-t-2 border-r-2 border-[var(--accent-primary)]" />
      <div className="absolute bottom-0 left-0 w-1.5 h-1.5 border-b-2 border-l-2 border-[var(--accent-primary)]" />
      <div className="absolute bottom-0 right-0 w-1.5 h-1.5 border-b-2 border-r-2 border-[var(--accent-primary)]" />
    </div>
  );
};
