import { Point, GraphBounds } from './viewport-types';

export const DEFAULT_MARGIN_RATIO = 0.10;
export const MIN_PADDING_PX = 40;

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

  const rawWidth = Math.max(maxX - minX, 100);
  const rawHeight = Math.max(maxY - minY, 100);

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
