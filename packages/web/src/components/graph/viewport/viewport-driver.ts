import { CanvasViewport, GraphBounds, Point, Size } from './viewport-types';

export interface IViewportDriver {
  /**
   * Retrieves the current camera viewport (x, y, zoom).
   */
  getViewport(): CanvasViewport;

  /**
   * Sets the canvas viewport coordinates directly.
   * @param immediate If true, bypasses animation transitions for real-time 60 FPS dragging.
   */
  setViewport(vp: CanvasViewport, immediate?: boolean): void;

  /**
   * Returns the dynamic world bounding box of all nodes in the graph.
   */
  getGraphBounds(): GraphBounds;

  /**
   * Returns the client size of the main canvas container.
   */
  getCanvasSize(): Size;

  /**
   * Subscribes to viewport camera updates (pan, zoom).
   * @returns Cleanup unsubscribe function.
   */
  onViewportChange(callback: (vp: CanvasViewport) => void): () => void;

  /**
   * Smoothly pans the camera to center on a world point.
   */
  panTo(worldPoint: Point, durationMs?: number): void;

  /**
   * Zooms the canvas in or out centered at a specific focal point.
   */
  zoomAt(focusPoint: Point, zoomDelta: number): void;

  /**
   * Disposes any active listeners or timer references.
   */
  destroy?(): void;
}
