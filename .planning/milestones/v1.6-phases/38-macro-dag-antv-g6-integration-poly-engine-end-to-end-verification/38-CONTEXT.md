# Phase 38: Macro DAG (AntV G6) Integration & Poly-Engine End-to-End Verification - Context

**Milestone:** v1.6 Dynamic Canvas Viewport & Graph Minimap Engine
**Phase Goal:** Integrate the unified minimap engine into the Macro DAG (`MacroGraphCanvas.tsx`) via `G6ViewportDriver`, replacing the legacy unstyled G6 plugin, and verify end-to-end performance and visual consistency across all views and themes.
**Created Date:** 2026-11-27

---

## Decisions & User Alignment

1. **Minimap Housing & State Integration:**
   - Completely remove the legacy unstyled `@antv/g6` minimap plugin configuration from `MacroGraphCanvas.tsx`.
   - Wire `ThemedMinimapHousing` alongside `MacroToolbar`, binding to the global project store's `showMinimap` and `toggleMinimap` properties.
   - Maintain parity with `GraphCanvas.tsx`, including the global 'M' key shortcut to collapse/expand the minimap.

2. **G6 Viewport Driver Sync (`G6ViewportDriver`):**
   - Implement `IViewportDriver` for AntV G6 (`G6ViewportDriver` implementing `getViewport`, `setViewport`, `getGraphBounds`, `getCanvasSize`, `onViewportChange`, `panTo`, `zoomAt`).
   - Listen to G6 canvas camera events (`viewportchange`, pan, zoom) with RAF decoupling and concurrency lock to ensure seamless bidirectional synchronization at 60 FPS without recursion loops.

3. **Radar Node & Corridor Extraction:**
   - Derive radar nodes (`RadarNodeItem`) and edges (`RadarEdgeItem`) directly from the structured `graphData` transformed by `g6-adapter.ts`.
   - Extract bounding box positions and dimensions dynamically, harmonizing node statuses (completed, in_progress, pending) with the Canvas 2D status radar glyphs.

4. **Poly-Engine End-to-End & Cross-Theme Verification:**
   - Verify smooth switching and interaction parity between 2D Plan DAG (`@xyflow/react`) and Macro DAG (`@antv/g6`).
   - Automated unit and integration tests confirming memory safety, clean disposal, and zero visual regressions across all 17 themes and 100+ node macro graphs.

---

## Key Interfaces & Target Files
- `packages/web/src/components/graph/viewport/g6-driver.ts`: Concrete `IViewportDriver` for AntV G6.
- `packages/web/src/components/graph/macro/MacroGraphCanvas.tsx`: Integration of `ThemedMinimapHousing` and `G6ViewportDriver`.
- `packages/web/src/components/graph/macro/MacroToolbar.tsx`: Updated minimap toggle binding to global store.
- `packages/web/test/g6-viewport-driver.test.ts`: Comprehensive test suite for G6 viewport transformations and radar synchronization.
