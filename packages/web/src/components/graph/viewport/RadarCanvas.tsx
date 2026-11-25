import React, { useRef, useEffect } from 'react';
import { Size, GraphBounds } from './viewport-types';
import {
  RadarNodeItem,
  RadarEdgeItem,
  setupHiDPICanvas,
  renderRadarNodes,
  renderRadarEdges,
} from './radar-rasterizer';

export interface RadarCanvasProps {
  nodes: RadarNodeItem[];
  edges?: RadarEdgeItem[];
  bounds: GraphBounds;
  size: Size;
  className?: string;
}

export const RadarCanvas: React.FC<RadarCanvasProps> = ({
  nodes,
  edges = [],
  bounds,
  size,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = setupHiDPICanvas(canvas, size.width, size.height);
    if (!ctx) return;

    // Clear previous drawing
    ctx.clearRect(0, 0, size.width, size.height);

    // Render dependency corridors first
    renderRadarEdges(ctx, edges, bounds, size);

    // Render status radar node glyphs on top
    renderRadarNodes(ctx, nodes, bounds, size);
  }, [nodes, edges, bounds, size]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none block absolute top-0 left-0 ${className}`}
      style={{
        width: `${size.width}px`,
        height: `${size.height}px`,
      }}
    />
  );
};
