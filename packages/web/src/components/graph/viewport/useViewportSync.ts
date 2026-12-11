import { useEffect, useRef, useState, useCallback } from 'react';
import { IViewportDriver } from './viewport-driver';
import {
  CanvasViewport,
  Point,
  Size,
  ViewfinderRect,
} from './viewport-types';
import {
  calculateViewfinderRect,
  getMinimapScaleAndOffsets,
  minimapToWorld,
} from './viewport-matrix';

export interface UseViewportSyncOptions {
  driver: IViewportDriver | null;
  minimapSize: Size;
}

export function useViewportSync({ driver, minimapSize }: UseViewportSyncOptions) {
  const [viewfinderRect, setViewfinderRect] = useState<ViewfinderRect>({
    x: 0,
    y: 0,
    width: 20,
    height: 20,
  });

  const interactionSourceRef = useRef<'minimap' | 'canvas' | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startVpX: number;
    startVpY: number;
  } | null>(null);

  // Dual-touch tracking for pinch-to-zoom (REQ-TOUCH-01)
  const touchPointersRef = useRef<Map<number, Point>>(new Map());
  const initialPinchDistRef = useRef<number | null>(null);
  const initialPinchZoomRef = useRef<number>(1);

  const rafIdRef = useRef<number | null>(null);

  // Sync viewfinder when main canvas moves
  const updateFromCanvas = useCallback(
    (vp: CanvasViewport) => {
      if (!driver) return;
      if (interactionSourceRef.current === 'minimap') return; // Concurrency lock

      const bounds = driver.getGraphBounds();
      const canvasSize = driver.getCanvasSize();
      const rect = calculateViewfinderRect(vp, bounds, minimapSize, canvasSize, true);
      setViewfinderRect(rect);
    },
    [driver, minimapSize]
  );

  useEffect(() => {
    if (!driver) return;

    // Initial sync
    const initialVp = driver.getViewport();
    updateFromCanvas(initialVp);

    const unsub = driver.onViewportChange((vp) => {
      updateFromCanvas(vp);
    });

    return () => {
      unsub();
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [driver, updateFromCanvas]);

  // Pointer drag on viewfinder (60 FPS RAF)
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!driver) return;
      e.stopPropagation();

      const target = e.currentTarget;
      target.setPointerCapture(e.pointerId);
      interactionSourceRef.current = 'minimap';

      const currentVp = driver.getViewport();

      // Track active pointer for multi-touch pinch gestures
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (touchPointersRef.current.size === 2) {
        // Initialize pinch distance
        const pts = Array.from(touchPointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        initialPinchDistRef.current = dist > 0 ? dist : 1;
        initialPinchZoomRef.current = currentVp.zoom;
      }

      dragStartRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startVpX: currentVp.x,
        startVpY: currentVp.y,
      };
    },
    [driver]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!driver) return;

      // Update pointer in touch map
      if (touchPointersRef.current.has(e.pointerId)) {
        touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Handle dual-touch pinch zoom
      if (touchPointersRef.current.size === 2 && initialPinchDistRef.current !== null) {
        const pts = Array.from(touchPointersRef.current.values());
        const currentDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const scaleFactor = currentDist / initialPinchDistRef.current;

        const newZoom = Math.max(0.1, Math.min(3.0, initialPinchZoomRef.current * scaleFactor));
        const currentVp = driver.getViewport();
        driver.setViewport({ x: currentVp.x, y: currentVp.y, zoom: newZoom }, true);
        return;
      }

      if (!dragStartRef.current) return;
      if (dragStartRef.current.pointerId !== e.pointerId) return;

      const { startX, startY, startVpX, startVpY } = dragStartRef.current;
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }

      rafIdRef.current = requestAnimationFrame(() => {
        const bounds = driver.getGraphBounds();
        const { scale } = getMinimapScaleAndOffsets(bounds, minimapSize);
        const currentVp = driver.getViewport();

        // 1 minimap pixel translates to (1 / scale) world units
        // Canvas coordinate: x_canvas = -worldX * zoom => deltaVpX = -deltaMinimapX * (zoom / scale)
        const worldDeltaX = deltaX / scale;
        const worldDeltaY = deltaY / scale;

        const newVpX = startVpX - worldDeltaX * currentVp.zoom;
        const newVpY = startVpY - worldDeltaY * currentVp.zoom;

        driver.setViewport({ x: newVpX, y: newVpY, zoom: currentVp.zoom }, true);

        // Optimistically update viewfinder rect
        const canvasSize = driver.getCanvasSize();
        const updatedRect = calculateViewfinderRect(
          { x: newVpX, y: newVpY, zoom: currentVp.zoom },
          bounds,
          minimapSize,
          canvasSize,
          true
        );
        setViewfinderRect(updatedRect);
      });
    },
    [driver, minimapSize]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      touchPointersRef.current.delete(e.pointerId);
      if (touchPointersRef.current.size < 2) {
        initialPinchDistRef.current = null;
      }

      if (dragStartRef.current?.pointerId === e.pointerId) {
        dragStartRef.current = null;
        interactionSourceRef.current = null;
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // pointer might have been released already
        }
      }
    },
    []
  );

  // Click-to-pan on minimap surface (SYNC-02)
  const handleMinimapClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!driver) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const clickPt: Point = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };

      const bounds = driver.getGraphBounds();
      const worldTarget = minimapToWorld(clickPt, bounds, minimapSize);
      driver.panTo(worldTarget, 300);
    },
    [driver, minimapSize]
  );

  // Wheel zoom over minimap (SYNC-03)
  const handleMinimapWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (!driver) return;
      e.preventDefault();
      e.stopPropagation();

      const rect = e.currentTarget.getBoundingClientRect();
      const cursorPt: Point = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };

      // Zoom delta normalized
      const zoomDelta = e.deltaY < 0 ? 0.15 : -0.15;
      driver.zoomAt(cursorPt, zoomDelta);
    },
    [driver]
  );

  return {
    viewfinderRect,
    interactionSource: interactionSourceRef.current,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleMinimapClick,
    handleMinimapWheel,
  };
}
