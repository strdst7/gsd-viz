import { Point, Size, GraphBounds } from './viewport-types';
import { worldToMinimap } from './viewport-matrix';

export interface RadarNodeItem {
  id?: string;
  position: Point;
  status?: 'completed' | 'in-progress' | 'blocked' | 'pending' | string;
  width?: number;
  height?: number;
}

export interface RadarEdgeItem {
  sourcePos: Point;
  targetPos: Point;
}

export const RADAR_STATUS_COLORS: Record<string, string> = {
  completed: '#10b981', // emerald
  'in-progress': '#06b6d4', // cyan / active accent
  blocked: '#ef4444', // crimson alert
  pending: 'rgba(160, 160, 160, 0.4)', // muted slate
};

/**
 * Prepares a high-DPI retina canvas buffer with DPR scaling.
 */
export function setupHiDPICanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  customDpr?: number
): CanvasRenderingContext2D | null {
  const dpr = customDpr ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const safeDpr = Math.max(dpr, 1);

  canvas.width = Math.round(width * safeDpr);
  canvas.height = Math.round(height * safeDpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); // reset transform
    ctx.scale(safeDpr, safeDpr);
  }
  return ctx;
}

/**
 * Batch renders downscaled radar node glyphs into the Canvas 2D context.
 */
export function renderRadarNodes(
  ctx: CanvasRenderingContext2D,
  nodes: RadarNodeItem[],
  bounds: GraphBounds,
  minimapSize: Size
): void {
  for (const node of nodes) {
    const miniPos = worldToMinimap(node.position, bounds, minimapSize);
    const status = node.status || 'pending';
    const color = RADAR_STATUS_COLORS[status] || RADAR_STATUS_COLORS.pending;

    ctx.save();
    if (status === 'blocked') {
      // Red diamond alert glyph
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(miniPos.x, miniPos.y - 3.5);
      ctx.lineTo(miniPos.x + 3.5, miniPos.y);
      ctx.lineTo(miniPos.x, miniPos.y + 3.5);
      ctx.lineTo(miniPos.x - 3.5, miniPos.y);
      ctx.closePath();
      ctx.fill();
    } else if (status === 'in-progress') {
      // Cyan dot with outer focus ring
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(miniPos.x, miniPos.y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(miniPos.x, miniPos.y, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (status === 'completed') {
      // Solid emerald dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(miniPos.x, miniPos.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pending muted small dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(miniPos.x, miniPos.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * Batch renders single-stroke dependency corridor paths into the Canvas 2D context.
 */
export function renderRadarEdges(
  ctx: CanvasRenderingContext2D,
  edges: RadarEdgeItem[],
  bounds: GraphBounds,
  minimapSize: Size
): void {
  if (edges.length === 0) return;

  ctx.save();
  ctx.strokeStyle = 'rgba(120, 120, 120, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();

  for (const edge of edges) {
    const src = worldToMinimap(edge.sourcePos, bounds, minimapSize);
    const tgt = worldToMinimap(edge.targetPos, bounds, minimapSize);

    ctx.moveTo(src.x, src.y);
    ctx.lineTo(tgt.x, tgt.y);
  }

  ctx.stroke();
  ctx.restore();
}
