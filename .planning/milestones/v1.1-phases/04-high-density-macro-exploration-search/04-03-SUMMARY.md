# Phase 04 Plan 03: AntV G6 High-Density Macro DAG Summary

**One-liner:** High-density macro topological DAG view powered by AntV G6 v5 with Canvas acceleration, interactive zoom/pan/minimap, multi-layout engines, and slide-over markdown drawer integration.

## Key Changes Implemented

1. **Installed `@antv/g6` v5:**
   - Added `@antv/g6` to `packages/web` dependencies.
   - Vetted and secured package installation with zero high/critical unhandled dependencies.

2. **Whole-Project G6 Graph Data Adapter (`g6-adapter.ts`):**
   - Transformed complete `ProjectSnapshot` multi-phase graphs into AntV G6 node/edge/combo models.
   - Preserved plan status color theming (emerald for completed, cyan for in-progress, rose for blocked, slate for planned/pending).
   - Created phase combos to visually cluster plans into hierarchical phases.
   - Filtered non-existent dependency targets to prevent broken edges.
   - Added security sanitizer `sanitizeDocumentPath` ensuring relative path containment (T-04-06).
   - Added `generateMockMacroProject(nodeCount)` synthetic generator supporting >250 nodes for performance benchmarking.

3. **MacroGraphCanvas & MacroToolbar (`MacroGraphCanvas.tsx`, `MacroToolbar.tsx`):**
   - Implemented `MacroGraphCanvas` hosting G6 `Graph` instance with smooth Canvas-accelerated rendering.
   - Built `MacroToolbar` supporting:
     * Zoom In / Zoom Out
     * Zoom-to-fit (Fit View)
     * Layout switching on the fly (Dagre hierarchical, Concentric radial, Force-directed)
     * Minimap toggle control
     * Live Node / Edge counters
   - Attached `NodeEvent.CLICK` handler linking directly to `openDocument(path)` to trigger the slide-over markdown preview drawer (D-01).
   - Attached `ResizeObserver` for smooth resizing and enforced `graph.destroy()` on unmount to prevent memory leaks (T-04-05).

4. **ViewMode Switcher Integration:**
   - Extended `ViewMode` union in `ViewModeTabs.tsx` with `'macro'` ("Macro DAG" with Globe icon).
   - Integrated full-width macro canvas container into `PhaseDashboard.tsx`.

5. **Test Suite:**
   - Authored unit tests in `packages/web/test/macro-graph.test.ts` validating empty snapshot handling, multi-phase transformation, missing dependency filtering, >250 node synthetic benchmarks, and path traversal security sanitization.

## Verification

- `npm --prefix packages/web run test`: All 46 tests passing across 10 test suites.
- `npm --prefix packages/web run build`: Vite build with TypeScript passes cleanly.

## Requirements Satisfied
- **GRAPH2D-03**: AntV G6 high-density whole-project macro DAG view with smooth 60fps pan/zoom, minimap, and slide-over markdown drawer linkage.
