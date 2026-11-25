# Requirements: v1.6 Dynamic Canvas Viewport & Graph Minimap Engine

## Milestone Scope

Provide responsive, hardware-accelerated canvas minimap navigation, viewport tracking, and interactive spatial controls across both 2D Plan DAG (React Flow) and Macro DAG (AntV G6) views in `gsd-viz`.

---

## Active Requirements

### Spatial Projection & Coordinate Transform Engine (COORD)

- [ ] **COORD-01**: User can navigate coordinates seamlessly via a mathematically verified bounding box and projection matrix between graph world coordinates and minimap local coordinates, preserving aspect ratio with safety padding.
- [ ] **COORD-02**: System handles negative and displaced node coordinates (from Dagre/force layouts) without clipping or distortion in the minimap viewport.

### Viewport Driver Abstraction & Bidirectional Synchronization (SYNC)

- [ ] **SYNC-01**: User can drag the viewport viewfinder box with 60 FPS bidirectional synchronization to the main canvas view without feedback stutter or event recursion loops.
- [ ] **SYNC-02**: User can click anywhere on the minimap to smoothly recenter the main canvas viewport onto that graph location.
- [ ] **SYNC-03**: User can scroll the mouse wheel over the minimap to zoom the main canvas in/out centered at the cursor coordinate.
- [ ] **SYNC-04**: System supports a unified `IViewportDriver` contract bridging both 2D Plan DAG (@xyflow/react) and Macro DAG (@antv/g6).

### Dense Graph Canvas 2D Radar Engine (RADAR)

- [ ] **RADAR-01**: User can monitor dense graphs (100+ nodes) with <2ms frame times via a Canvas 2D batch rasterizer that downscales nodes into micro geometric primitives.
- [ ] **RADAR-02**: User can instantly discern plan statuses in the minimap via high-contrast mini radar status glyphs (completed green, in-progress pulse ring, blocked red, pending muted).
- [ ] **RADAR-03**: System supports crisp display across high-DPI screens via automatic `window.devicePixelRatio` scaling.

### Thematic & Morphological Framing (THEME)

- [ ] **THEME-01**: User sees the minimap container and framing dynamically harmonized with active theme geometry profiles (`data-geometry`: CAD crosshairs, CRT scanlines/tint, Wipeout chamfers, Dieter Rams tactile borders).
- [ ] **THEME-02**: User can toggle, collapse, and dock the minimap using a keyboard shortcut ('M') or a header control button.
- [ ] **THEME-03**: User receives subtle audio-tactile telemetry feedback (clicks/blips) when snapping to boundaries or recentering.

---

## Future Requirements (Deferred)

- **COLLAB-01**: Real-time team presence, remote cursors, and spatial broadcast indicators on minimap.
- **TOUCH-01**: Multi-touch pinch-to-zoom gestures directly within the minimap viewport box for mobile and tablet touchscreens.
- **CONTOUR-01**: Heatmap density contours indicating cluster bottlenecks and phase concurrency in the minimap background.

---

## Out of Scope

- **Interactive Node Editing in Minimap**: Node dragging, editing, or selection is intentionally prohibited within the minimap to prevent accidental graph mutations and coordinate jitter.
- **Rendering Full DOM Nodes / Rich Text Inside Minimap**: Rendering HTML card DOM or text inside the minimap is excluded to prevent DOM thrashing and preserve 60 FPS performance on 100+ node graphs.
- **Global React State for Viewport Coordinates**: High-frequency mouse movements will bypass top-level Zustand/React Context re-renders via RAF and direct DOM `translate3d` transforms.

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| COORD-01 | Phase 34 | Complete |
| COORD-02 | Phase 34 | Complete |
| SYNC-01 | Phase 35 | Complete |
| SYNC-02 | Phase 35 | Complete |
| SYNC-03 | Phase 35 | Complete |
| SYNC-04 | Phase 35 | Complete |
| RADAR-01 | Phase 36 | Complete |
| RADAR-02 | Phase 36 | Complete |
| RADAR-03 | Phase 36 | Complete |
| THEME-01 | Phase 37 | Complete |
| THEME-02 | Phase 37 | Complete |
| THEME-03 | Phase 37 | Complete |
