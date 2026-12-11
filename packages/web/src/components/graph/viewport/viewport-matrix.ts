import { Point, Size, GraphBounds, CanvasViewport, ViewfinderRect } from './viewport-types';

export const DEFAULT_MARGIN_RATIO = 0.10;
export const MIN_PADDING_PX = 40;

export interface MinimapScaleAndOffsets {
  scale: number;
  offsetX: number;
  offsetY: number;
}

/**
 * Computes the world bounding envelope of graph nodes, supporting negative coordinates
 * (e.g. from Dagre layouts) and dynamic safety padding margins.
 */
export function computeGraphBounds(
  nodes: Array<{ position: Point; width?: number; height?: number }>,
  marginRatio: number = DEFAULT_MARGIN_RATIO
): GraphBounds {
  if (nodes.length === 0) {
    const minX = 0;
    const minY = 0;
    const maxX = 100;
    const maxY = 100;
    const width = 100;
    const height = 100;
    const paddingX = Math.max(width * marginRatio, MIN_PADDING_PX);
    const paddingY = Math.max(height * marginRatio, MIN_PADDING_PX);

    return {
      minX,
      minY,
      maxX,
      maxY,
      width,
      height,
      paddedMinX: minX - paddingX,
      paddedMinY: minY - paddingY,
      paddedMaxX: maxX + paddingX,
      paddedMaxY: maxY + paddingY,
      paddedWidth: maxX + paddingX - (minX - paddingX),
      paddedHeight: maxY + paddingY - (minY - paddingY),
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of nodes) {
    const x = node.position.x;
    const y = node.position.y;
    const w = node.width ?? 150;
    const h = node.height ?? 60;

    const right = x + w;
    const bottom = y + h;

    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (right > maxX) maxX = right;
    if (bottom > maxY) maxY = bottom;
  }

  const rawWidth = Math.max(maxX - minX, 1);
  const rawHeight = Math.max(maxY - minY, 1);

  const paddingX = Math.max(rawWidth * marginRatio, MIN_PADDING_PX);
  const paddingY = Math.max(rawHeight * marginRatio, MIN_PADDING_PX);

  const paddedMinX = minX - paddingX;
  const paddedMinY = minY - paddingY;
  const paddedMaxX = maxX + paddingX;
  const paddedMaxY = maxY + paddingY;

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: rawWidth,
    height: rawHeight,
    paddedMinX,
    paddedMinY,
    paddedMaxX,
    paddedMaxY,
    paddedWidth: paddedMaxX - paddedMinX,
    paddedHeight: paddedMaxY - paddedMinY,
  };
}

/**
 * Calculates uniform scale factor S and centering offsets (letterbox/pillarbox)
 * strictly preserving graph aspect ratio inside the minimap box.
 */
export function getMinimapScaleAndOffsets(
  bounds: GraphBounds,
  minimapSize: Size
): MinimapScaleAndOffsets {
  const safePaddedW = Math.max(bounds.paddedWidth, 1);
  const safePaddedH = Math.max(bounds.paddedHeight, 1);
  const safeMiniW = Math.max(minimapSize.width, 1);
  const safeMiniH = Math.max(minimapSize.height, 1);

  let S = Math.min(safeMiniW / safePaddedW, safeMiniH / safePaddedH);
  if (!isFinite(S) || S <= 0) {
    S = 1;
  }

  const offsetX = (safeMiniW - safePaddedW * S) / 2;
  const offsetY = (safeMiniH - safePaddedH * S) / 2;

  return { scale: S, offsetX, offsetY };
}

/**
 * Projects a graph world coordinate point into local minimap canvas pixel coordinates.
 */
export function worldToMinimap(
  worldPt: Point,
  bounds: GraphBounds,
  minimapSize: Size
): Point {
  const { scale, offsetX, offsetY } = getMinimapScaleAndOffsets(bounds, minimapSize);
  return {
    x: offsetX + (worldPt.x - bounds.paddedMinX) * scale,
    y: offsetY + (worldPt.y - bounds.paddedMinY) * scale,
  };
}

/**
 * Performs exact inverse projection, converting a local minimap pixel point back into world coordinates.
 */
export function minimapToWorld(
  minimapPt: Point,
  bounds: GraphBounds,
  minimapSize: Size
): Point {
  const { scale, offsetX, offsetY } = getMinimapScaleAndOffsets(bounds, minimapSize);
  return {
    x: bounds.paddedMinX + (minimapPt.x - offsetX) / scale,
    y: bounds.paddedMinY + (minimapPt.y - offsetY) / scale,
  };
}

/**
 * Derives the active camera viewfinder box rectangle in minimap space.
 * Clamps coordinates within minimap boundaries when clamp=true.
 */
export function calculateViewfinderRect(
  viewport: CanvasViewport,
  bounds: GraphBounds,
  minimapSize: Size,
  canvasSize: Size,
  clamp: boolean = true
): ViewfinderRect {
  const { scale, offsetX, offsetY } = getMinimapScaleAndOffsets(bounds, minimapSize);
  const safeZoom = Math.max(viewport.zoom > 0 ? viewport.zoom : 1, 0.0001);
  const safeCanvasW = Math.max(canvasSize.width, 1);
  const safeCanvasH = Math.max(canvasSize.height, 1);

  // In React Flow / canvas coordinates:
  // screen (0, 0) = viewport.x + worldX * zoom => worldLeft = -viewport.x / zoom
  const worldLeft = -viewport.x / safeZoom;
  const worldTop = -viewport.y / safeZoom;
  const worldVisWidth = safeCanvasW / safeZoom;
  const worldVisHeight = safeCanvasH / safeZoom;

  const vx = offsetX + (worldLeft - bounds.paddedMinX) * scale;
  const vy = offsetY + (worldTop - bounds.paddedMinY) * scale;
  let vw = worldVisWidth * scale;
  let vh = worldVisHeight * scale;

  // Enforce minimum touchable handle dimension
  vw = Math.max(vw, 4);
  vh = Math.max(vh, 4);

  if (!clamp) {
    return { x: vx, y: vy, width: vw, height: vh };
  }

  const safeMiniW = Math.max(minimapSize.width, 1);
  const safeMiniH = Math.max(minimapSize.height, 1);

  const clampedW = Math.min(vw, safeMiniW);
  const clampedH = Math.min(vh, safeMiniH);
  const clampedX = Math.max(0, Math.min(vx, safeMiniW - clampedW));
  const clampedY = Math.max(0, Math.min(vy, safeMiniH - clampedH));

  return {
    x: clampedX,
    y: clampedY,
    width: clampedW,
    height: clampedH,
  };
}
