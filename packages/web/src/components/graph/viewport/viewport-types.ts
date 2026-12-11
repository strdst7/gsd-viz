export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface GraphBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  paddedMinX: number;
  paddedMinY: number;
  paddedMaxX: number;
  paddedMaxY: number;
  paddedWidth: number;
  paddedHeight: number;
}

export interface CanvasViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface ViewfinderRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NodeSpatialSummary {
  id: string;
  position: Point;
  width?: number;
  height?: number;
}
