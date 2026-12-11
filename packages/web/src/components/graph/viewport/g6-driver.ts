import type { Graph } from '@antv/g6';
import { IViewportDriver } from './viewport-driver';
import { CanvasViewport, GraphBounds, Point, Size } from './viewport-types';

export interface G6DriverOptions {
  getGraph: () => Graph | null;
  getBounds: () => GraphBounds;
  getContainer: () => HTMLElement | null;
}

export class G6ViewportDriver implements IViewportDriver {
  private getGraph: () => Graph | null;
  private getBounds: () => GraphBounds;
  private getContainer: () => HTMLElement | null;
  private listeners: Set<(vp: CanvasViewport) => void> = new Set();
  private currentViewport: CanvasViewport = { x: 0, y: 0, zoom: 1 };
  private cleanupGraphEvents?: () => void;

  constructor(options: G6DriverOptions) {
    this.getGraph = options.getGraph;
    this.getBounds = options.getBounds;
    this.getContainer = options.getContainer;
  }

  public bindGraphEvents(graph: Graph): void {
    if (this.cleanupGraphEvents) {
      this.cleanupGraphEvents();
    }

    const handleViewportChange = () => {
      const vp = this.getViewport();
      this.notifyViewportChange(vp);
    };

    // Listen to G6 canvas transform & view change events
    graph.on('viewportchange', handleViewportChange);
    graph.on('afterlayout', handleViewportChange);
    graph.on('wheel', handleViewportChange);

    this.cleanupGraphEvents = () => {
      try {
        graph.off('viewportchange', handleViewportChange);
        graph.off('afterlayout', handleViewportChange);
        graph.off('wheel', handleViewportChange);
      } catch {
        // Safe disposal
      }
    };
  }

  public notifyViewportChange(vp: CanvasViewport): void {
    this.currentViewport = vp;
    for (const listener of this.listeners) {
      try {
        listener(vp);
      } catch (err) {
        console.error('Error in G6 viewport change listener:', err);
      }
    }
  }

  public getViewport(): CanvasViewport {
    const graph = this.getGraph();
    if (graph) {
      try {
        const zoom = typeof graph.getZoom === 'function' ? graph.getZoom() : 1;
        const translation = typeof graph.getPosition === 'function' 
          ? graph.getPosition() 
          : (typeof (graph as any).getTranslation === 'function' ? (graph as any).getTranslation() : [0, 0]);
        
        const x = Array.isArray(translation) ? translation[0] : (translation?.x ?? 0);
        const y = Array.isArray(translation) ? translation[1] : (translation?.y ?? 0);

        this.currentViewport = { x, y, zoom: zoom || 1 };
      } catch {
        // Fallback to cached
      }
    }
    return this.currentViewport;
  }

  public setViewport(vp: CanvasViewport, immediate: boolean = true): void {
    this.currentViewport = vp;
    const graph = this.getGraph();
    if (!graph) return;

    try {
      const current = this.getViewport();
      const zoomRatio = vp.zoom / (current.zoom || 1);
      
      if (Math.abs(zoomRatio - 1) > 0.0001 && typeof graph.zoomTo === 'function') {
        (graph as any).zoomTo(vp.zoom, undefined, immediate ? false : { duration: 250 });
      }

      const dx = vp.x - current.x;
      const dy = vp.y - current.y;
      if ((Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) && typeof graph.translateBy === 'function') {
        (graph as any).translateBy([dx, dy], immediate ? false : { duration: 250 });
      }
    } catch (err) {
      console.warn('Error setting G6 viewport:', err);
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

  public panTo(worldPoint: Point, _durationMs: number = 300): void {
    const graph = this.getGraph();
    if (!graph) return;

    try {
      const containerSize = this.getCanvasSize();
      const currentVp = this.getViewport();
      
      // Calculate target translation so worldPoint is at canvas center:
      // screenX = vp.x + worldX * zoom => targetVp.x = containerSize.width / 2 - worldX * zoom
      const targetX = containerSize.width / 2 - worldPoint.x * currentVp.zoom;
      const targetY = containerSize.height / 2 - worldPoint.y * currentVp.zoom;

      this.setViewport({ x: targetX, y: targetY, zoom: currentVp.zoom }, false);
    } catch (err) {
      console.warn('Error panning G6 graph:', err);
    }
  }

  public zoomAt(focusPoint: Point, zoomDelta: number): void {
    const graph = this.getGraph();
    if (!graph) return;

    const currentVp = this.getViewport();
    const newZoom = Math.min(Math.max(currentVp.zoom * (1 + zoomDelta), 0.1), 3.0);
    const zoomRatio = newZoom / currentVp.zoom;

    const newX = focusPoint.x - (focusPoint.x - currentVp.x) * zoomRatio;
    const newY = focusPoint.y - (focusPoint.y - currentVp.y) * zoomRatio;

    this.setViewport({ x: newX, y: newY, zoom: newZoom }, true);
  }

  public destroy(): void {
    if (this.cleanupGraphEvents) {
      this.cleanupGraphEvents();
      this.cleanupGraphEvents = undefined;
    }
    this.listeners.clear();
  }
}
