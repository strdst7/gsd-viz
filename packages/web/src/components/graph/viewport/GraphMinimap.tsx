import React from 'react';
import { IViewportDriver } from './viewport-driver';
import { Size } from './viewport-types';
import { RadarNodeItem, RadarEdgeItem } from './radar-rasterizer';
import { RadarCanvas } from './RadarCanvas';
import { InteractiveViewfinder } from './InteractiveViewfinder';
import { useViewportSync } from './useViewportSync';

export interface GraphMinimapProps {
  driver: IViewportDriver | null;
  nodes: RadarNodeItem[];
  edges?: RadarEdgeItem[];
  size?: Size;
  className?: string;
  onMinimapClick?: () => void;
}

export const GraphMinimap: React.FC<GraphMinimapProps> = ({
  driver,
  nodes,
  edges = [],
  size = { width: 220, height: 140 },
  className = '',
  onMinimapClick,
}) => {
  const {
    viewfinderRect,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleMinimapClick,
    handleMinimapWheel,
  } = useViewportSync({ driver, minimapSize: size });

  const bounds = driver ? driver.getGraphBounds() : {
    minX: 0,
    minY: 0,
    maxX: 100,
    maxY: 100,
    width: 100,
    height: 100,
    paddedMinX: -20,
    paddedMinY: -20,
    paddedMaxX: 120,
    paddedMaxY: 120,
    paddedWidth: 140,
    paddedHeight: 140,
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    handleMinimapClick(e);
    if (onMinimapClick) onMinimapClick();
  };

  return (
    <div
      role="region"
      aria-label="Graph Radar Minimap"
      onClick={handleClick}
      onWheel={handleMinimapWheel}
      style={{
        width: `${size.width}px`,
        height: `${size.height}px`,
      }}
      className={`relative overflow-hidden select-none bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg shadow-xl cursor-crosshair ${className}`}
    >
      {/* Background batch rasterizer */}
      <RadarCanvas
        nodes={nodes}
        edges={edges}
        bounds={bounds}
        size={size}
      />

      {/* Foreground interactive viewfinder box */}
      <InteractiveViewfinder
        rect={viewfinderRect}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
    </div>
  );
};
