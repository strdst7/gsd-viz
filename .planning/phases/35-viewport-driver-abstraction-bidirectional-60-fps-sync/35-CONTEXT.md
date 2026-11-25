# Phase 35: Viewport Driver Abstraction & Bidirectional 60 FPS Sync - Context

## Decisions

- **Driver Contract**: `packages/web/src/components/graph/viewport/viewport-driver.ts` defining `IViewportDriver` with `getViewport()`, `setViewport(vp, immediate)`, `getGraphBounds()`, `getCanvasSize()`, `onViewportChange(cb)`, `panTo(worldPoint, durationMs)`, `zoomAt(minimapPoint, delta)`.
- **Feedback Loop Mitigation**: `interactionSourceRef: 'minimap' | 'canvas' | null` preventing the canvas event emitter from echoing back to the minimap during active dragging, and vice-versa.
- **Draggable Viewfinder Controller**: Pointer Events API with `setPointerCapture` and `releasePointerCapture` on the viewfinder element, updating direct DOM `translate3d` via RAF during active drag without triggering top-level React state re-renders.
- **Concrete Driver**: `ReactFlowViewportDriver` wrapping `useReactFlow()` instance.
- **Interactive Minimap Foundation**: `<InteractiveViewfinder />` and hook `useViewportSync` bridging the driver to the viewfinder DOM element.
