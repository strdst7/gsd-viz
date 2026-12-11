import type { ReactFlowInstance } from '@xyflow/react';
import { IViewportDriver } from './viewport-driver';
import { CanvasViewport, GraphBounds, Point, Size } from './viewport-types';

export interface ReactFlowDriverOptions {
  getInstance: () => ReactFlowInstance | null;
  getBounds: () => GraphBounds;
  getContainer: () => HTMLElement | null;
}

export class ReactFlowViewportDriver implements IViewportDriver {
  private getInstance: () => ReactFlowInstance | null;
  private getBounds: () => GraphBounds;
  private getContainer: () => HTMLElement | null;
  private listeners: Set<(vp: CanvasViewport) => void> = new Set();
  private currentViewport: CanvasViewport = { x: 0, y: 0, zoom: 1 };

  constructor(options: ReactFlowDriverOptions) {
    this.getInstance = options.getInstance;
    this.getBounds = options.getBounds;
    this.getContainer = options.getContainer;
  }

  public notifyViewportChange(vp: CanvasViewport): void {
    this.currentViewport = vp;
    for (const listener of this.listeners) {
      try {
        listener(vp);
      } catch (err) {
        console.error('Error in viewport change listener:', err);
      }
    }
  }

  public getViewport(): CanvasViewport {
    const instance = this.getInstance();
    if (instance) {
      const rfVp = instance.getViewport();
      this.currentViewport = { x: rfVp.x, y: rfVp.y, zoom: rfVp.zoom };
    }
    return this.currentViewport;
  }

  public setViewport(vp: CanvasViewport, immediate: boolean = true): void {
    this.currentViewport = vp;
    const instance = this.getInstance();
    if (instance) {
      if (immediate) {
        instance.setViewport({ x: vp.x, y: vp.y, zoom: vp.zoom });
      } else {
        instance.setViewport({ x: vp.x, y: vp.y, zoom: vp.zoom }, { duration: 300 });
      }
    }
  }

  public getGraphBounds(): GraphBounds {
    return this.getBounds();
  }

  public getCanvasSize(): Size {
    const container = this.getContainer();
    if (container) {
      return {
        width: Math.max(container.clientWidth, 1),
        height: Math.max(container.clientHeight, 1),
      };
    }
    return { width: 800, height: 600 };
  }

  public onViewportChange(callback: (vp: CanvasViewport) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public panTo(worldPoint: Point, durationMs: number = 300): void {
    const instance = this.getInstance();
    if (instance) {
      instance.setCenter(worldPoint.x, worldPoint.y, { duration: durationMs });
    }
  }

  public zoomAt(focusPoint: Point, zoomDelta: number): void {
    const instance = this.getInstance();
    if (!instance) return;

    const currentVp = this.getViewport();
    const newZoom = Math.min(Math.max(currentVp.zoom * (1 + zoomDelta), 0.1), 3.0);
    const zoomRatio = newZoom / currentVp.zoom;

    // Adjust canvas translation so focusPoint remains stationary under the cursor:
    // screenX = vp.x + worldX * zoom => newVp.x = screenX - worldX * newZoom
    // Given screenPoint at focusPoint:
    const newX = focusPoint.x - (focusPoint.x - currentVp.x) * zoomRatio;
    const newY = focusPoint.y - (focusPoint.y - currentVp.y) * zoomRatio;

    this.setViewport({ x: newX, y: newY, zoom: newZoom }, true);
  }

  public destroy(): void {
    this.listeners.clear();
  }
}
