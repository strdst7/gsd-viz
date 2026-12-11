import React, { useEffect, useState } from 'react';
import { IViewportDriver } from './viewport-driver';
import { Size } from './viewport-types';
import { RadarNodeItem, RadarEdgeItem } from './radar-rasterizer';
import { GraphMinimap } from './GraphMinimap';
import { playTelemetrySound } from '../../wipeout/telemetry-sound';

export interface ThemedMinimapHousingProps {
  driver: IViewportDriver | null;
  nodes: RadarNodeItem[];
  edges?: RadarEdgeItem[];
  size?: Size;
  className?: string;
  badgeLabel?: string;
}

export const ThemedMinimapHousing: React.FC<ThemedMinimapHousingProps> = ({
  driver,
  nodes,
  edges = [],
  size = { width: 220, height: 140 },
  className = '',
  badgeLabel = 'RADAR NAV',
}) => {
  const [geometry, setGeometry] = useState<string>('standard');

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const activeGeometry = document.documentElement.getAttribute('data-geometry') || 'standard';
      setGeometry(activeGeometry);

      const observer = new MutationObserver(() => {
        const updated = document.documentElement.getAttribute('data-geometry') || 'standard';
        setGeometry(updated);
      });

      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-geometry'],
      });

      return () => observer.disconnect();
    }
  }, []);

  const handleMinimapClick = () => {
    playTelemetrySound('switch_press');
  };

  // Determine decoration elements based on morphological profile
  const isCad = geometry === 'cad';
  const isChamfered = geometry === 'chamfered';
  const isTechnical = geometry === 'technical';

  return (
    <div
      className={`relative group inline-block select-none ${
        isChamfered ? 'p-1 rounded-none [clip-path:polygon(0_0,calc(100%-12px)_0,100%_12px,100%_100%,12px_100%,0_calc(100%-12px))] bg-[var(--border-subtle)]' : ''
      } ${className}`}
    >
      {/* Header Pill / Status Badge */}
      <div className="absolute -top-3 left-3 z-10 px-1.5 py-0.5 text-[9px] font-mono tracking-wider uppercase bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:border-[var(--accent-primary)]/40 transition-colors shadow-sm pointer-events-none">
        {badgeLabel}
      </div>

      {/* CAD Profile Crosshairs */}
      {isCad && (
        <>
          <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-[var(--accent-primary)] z-20 pointer-events-none" />
          <div className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-[var(--accent-primary)] z-20 pointer-events-none" />
          <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-[var(--accent-primary)] z-20 pointer-events-none" />
          <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-[var(--accent-primary)] z-20 pointer-events-none" />
        </>
      )}

      {/* Technical CRT Brackets */}
      {isTechnical && (
        <>
          <div className="absolute top-1 left-1.5 text-[10px] font-mono text-[var(--accent-primary)] opacity-70 z-20 pointer-events-none">
            ┌
          </div>
          <div className="absolute bottom-1 right-1.5 text-[10px] font-mono text-[var(--accent-primary)] opacity-70 z-20 pointer-events-none">
            ┘
          </div>
        </>
      )}

      {/* Underlying Minimap Engine */}
      <GraphMinimap
        driver={driver}
        nodes={nodes}
        edges={edges}
        size={size}
        onMinimapClick={handleMinimapClick}
        className={`${
          isTechnical ? 'shadow-[0_0_15px_rgba(6,182,212,0.15)] border-[var(--accent-primary)]/40' : ''
        }`}
      />
    </div>
  );
};
