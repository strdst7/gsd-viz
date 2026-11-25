# Project Research Summary

**Project:** gsd-viz (Milestone v1.6: Dynamic Canvas Viewport & Graph Minimap Engine)  
**Domain:** Spatial Canvas Navigation, Viewport Synchronization, Dense Graph Downscaling & Thematic Morphology  
**Researched:** 2026-11-25  
**Confidence:** HIGH  

## Executive Summary

`gsd-viz` requires a unified, high-performance spatial navigation engine across its two primary canvas architectures: the **2D Plan DAG** (`@xyflow/react`) and the **Macro DAG** (`@antv/g6` v5). In dense multi-phase graphs (100+ nodes), engineers experience visual disorientation without continuous spatial anchoring. Existing built-in minimap solutions diverge in architecture, cannot share styling, cannot project `gsd-viz`'s signature morphological aesthetics (CAD crosshairs, CRT phosphor scanlines, Wipeout chamfers, Dieter Rams tactile bezels), and cause severe performance degradation when naively rendered through React state or SVG DOM cloning.

The expert-recommended approach is a **zero-new-dependency, decoupled dual-layer viewport engine**. High-frequency drag gestures and viewport camera synchronization are decoupled from React component reconciliation using an unbuffered `requestAnimationFrame` loop, W3C Pointer Events with Pointer Capture (`setPointerCapture`), and direct CSS hardware-accelerated transforms (`translate3d`). Graph topology downscaling is handled via a dedicated, batched Canvas 2D rasterizer that renders lightweight situational status radar dots (`completed`, `in-progress`, `blocked`, `pending`) in $<2\text{ms}$ per frame, completely avoiding DOM thrashing.

The critical risks in this domain are **bidirectional ping-pong event recursion loops** between the minimap and canvas, **coordinate frame distortion** across aspect ratio boundaries and negative coordinate layouts, **PointerEvent capture loss** during rapid mouse sweeps, and **Retina/High-DPI blurriness**. These risks are mitigated by a formal mathematical projection pipeline (`worldToMinimap`, `minimapToWorld`), an active interaction-lock state ref (`interactionSourceRef`), and standard device-pixel-ratio canvas scaling.

---

## Key Findings

### Recommended Stack

The entire engine can and should be delivered with **zero new external npm dependencies**. The existing workspace libraries already contain optimal lower-level primitives:

- **`@xyflow/react` (`^12.12.1`)**: Powers Plan DAG; provides native viewport query and imperative manipulation methods (`setViewport`, `getViewport`, `fitView`).
- **`@antv/g6` (`^5.1.1`)**: Powers Macro DAG; provides camera translation (`translateTo`), zooming (`zoomTo`), and viewport coordinate projection.
- **HTML5 Canvas 2D (`OffscreenCanvas` / `HTMLCanvasElement`)**: High-density batch rasterization for 100+ node status glyphs and dependency corridors without DOM overhead.
- **W3C Pointer Events API (`setPointerCapture`)**: Seamless drag capture across container boundaries, preventing stuck viewfinder boxes.
- **`requestAnimationFrame` (rAF)**: Decoupled 60 FPS viewport synchronization without React render cascades.
- **CSS `clip-path` & Tailwind v4 Custom Properties**: Zero-overhead morphological styling adapting to active theme geometry.

### Expected Features

Detailed in [FEATURES.md](file:///C:/Users/C-Fu/Documents/gsd-viz/.planning/research/FEATURES.md):

**Must have (table stakes):**
- **Interactive Viewport Viewfinder ("Frustum Box")**: Draggable bounding box matching the current canvas viewport aspect ratio.
- **Click-to-Pan (Instant Navigation)**: Clicking anywhere on the minimap centers the main canvas on that coordinate.
- **Bidirectional 60 FPS Viewport Sync**: Canvas panning updates the minimap box; dragging the minimap pans the canvas smoothly.
- **Aspect Ratio Preservation & Dynamic Graph Bounds**: Uniform scaling accounting for negative node coordinates and dynamic bounding box shifts.
- **Minimap Collapsibility & Visibility Toggles**: Keyboard shortcut (`M`) and toolbar toggle with layout persistence.

**Should have (competitive differentiators):**
- **Thematic & Morphological Frame Harmonization**: Dynamic styling matching active `data-geometry` (CAD crosshair calipers, CRT scanline glow, Wipeout 45° chamfers, Dieter Rams tactile orange bezels).
- **Mini Radar Node Status Glyphs**: Color-coded situational awareness dots (`#10b981` done, pulsing accent running, `#f43f5e` blocked, muted pending).
- **Canvas 2D Simplified Node Downscaling**: Sub-2ms rasterization bypassing heavy card DOM nodes in dense graphs.
- **Minimap Wheel-to-Zoom**: Scrolling the mouse wheel over the minimap zooms the canvas centered at the minimap cursor point.

**Defer (v2+):**
- **3D Cosmos Viewport Minimap Gizmo**: Deferred to future 3D scene graph milestones.
- **Multi-User Viewport Ghosting**: Deferred until multi-user collaborative sync is scoped.
- **Interactive Node Dragging Inside Minimap**: Anti-feature; rejected due to coordinate micro-jitter and gesture clashes.

### Architecture Approach

Detailed in [ARCHITECTURE.md](file:///C:/Users/C-Fu/Documents/gsd-viz/.planning/research/ARCHITECTURE.md):

The architecture decouples the viewport system into four clear layers:
1. **Presentation & Shell Layer (`MinimapMorphShell`)**: Adapts visual framing based on active `data-geometry` and CSS theme variables.
2. **Minimap Viewport & Chrome Layer (`GraphMinimap`, `MinimapViewfinder`)**: Draggable HTML/SVG viewfinder overlaid on top of a static raster canvas.
3. **Canvas 2D Radar Layer (`MinimapRadarCanvas`)**: High-speed rasterizer for node status dots and dependency corridors; redraws *only* on graph topology changes, never during panning.
4. **Coordinate Transformation & Driver Bridge (`IViewportDriver`)**: Unified abstraction implemented by `ReactFlowViewportDriver` and `G6ViewportDriver`, standardizing bounding box math and coordinate projections.

### Critical Pitfalls

Detailed in [PITFALLS.md](file:///C:/Users/C-Fu/Documents/gsd-viz/.planning/research/PITFALLS.md):

1. **Bidirectional Ping-Pong Event Recursion Loop**: Dragging the minimap updates the canvas, which fires an update back to the minimap.  
   *Mitigation:* Implement an `interactionSourceRef: 'minimap' | 'canvas' | null` transaction lock to strictly isolate programmatic echoes from active user gestures.
2. **Coordinate Space Skew & Negative Bounds Distortion**: Graph world offsets or negative node positions cause off-canvas drifting.  
   *Mitigation:* Formulate a strict transformation matrix pipeline incorporating dynamic padded bounding box calculations (`minX`, `minY`, `maxX`, `maxY`) and uniform aspect ratio scaling ($k = \min(w_m/w_g, h_m/h_g)$).
3. **React Re-Render Thrashing (Dropping 60 FPS)**: Storing drag `(x, y)` in React state re-renders entire node trees on every mousemove.  
   *Mitigation:* Update viewfinder DOM nodes directly via hardware-accelerated `translate3d` inside `requestAnimationFrame`, bypassing React component state during active drags.
4. **PointerEvent Capture Loss on Fast Sweeps**: Cursors moving outside the minimap bounds drop drag listeners.  
   *Mitigation:* Use `setPointerCapture(e.pointerId)` on `pointerdown` and bind fallback listeners to `window`.
5. **High-DPI Retina Display Blurriness**: Unscaled canvas buffers produce muddy status dots.  
   *Mitigation:* Scale canvas buffer dimensions by `window.devicePixelRatio` and apply `ctx.scale(dpr, dpr)`.

---

## Implications for Roadmap

Based on research findings, a 5-phase sequential implementation structure is recommended:

### Phase 1: Coordinate Transform Pipeline & Pure Viewport Math
**Rationale:** Coordinate projection math is the foundational contract for the entire engine. It has zero UI dependencies and can be fully unit-tested against edge cases (negative coordinates, zero-dimension graphs, extreme zoom levels).  
**Delivers:** Pure mathematical projection functions (`computeGraphBounds`, `worldToMinimap`, `minimapToWorld`, `calculateViewfinderRect`) with 100% test coverage.  
**Addresses:** Aspect ratio preservation, dynamic bounds calculation.  
**Avoids:** Coordinate space skew, aspect distortion, and infinite zoom drift (Pitfall 2).

### Phase 2: Viewport Driver Abstraction & Bidirectional Sync Coordinator
**Rationale:** Before building visual components, the engine abstraction must support both `@xyflow/react` and `@antv/g6` without circular event loops.  
**Delivers:** `IViewportDriver` contract, `ReactFlowViewportDriver`, `interactionSourceRef` concurrency lock, and decoupled RAF event synchronization loop.  
**Addresses:** Dual-engine compatibility foundation, 60 FPS pan/zoom tracking, click-to-pan handler.  
**Avoids:** Bidirectional ping-pong recursion loops (Pitfall 1), React re-render thrashing (Pitfall 3).

### Phase 3: High-Performance Canvas 2D Radar Engine
**Rationale:** Dense graphs require sub-2ms downscaling. Separating the static radar canvas from the interactive viewfinder guarantees panning does not trigger expensive redraws.  
**Delivers:** `<MinimapRadarCanvas />` component, status glyph batch rasterizer (`completed`, `in-progress`, `blocked`, `pending`), high-DPI retina scaling, and simplified dependency corridor rendering.  
**Addresses:** Mini radar node status glyphs, simplified geometric node downscaling.  
**Avoids:** Canvas 2D blurriness on Retina displays (Pitfall 6), main thread freezing during dense graph navigation.

### Phase 4: Interactive Viewfinder & Morphological Theming Shell
**Rationale:** With the coordinate pipeline and radar canvas operational, assemble the interactive viewfinder overlay and harmonize it with `gsd-viz`'s 18 themes and 10 geometry profiles.  
**Delivers:** `<MinimapViewfinder />` with pointer capture and drag offsets, `<MinimapMorphShell />` supporting CAD crosshairs, CRT scanlines, Wipeout chamfers, and Dieter Rams bezels; toolbar collapse/expand toggle (`M` hotkey).  
**Addresses:** Interactive viewport viewfinder, theme harmonization, minimap collapsibility.  
**Avoids:** PointerEvent capture loss (Pitfall 4), CSS `clip-path` and `backdrop-filter` compositing crashes (Pitfall 7).

### Phase 5: AntV G6 Macro Integration & Poly-Engine End-to-End Verification
**Rationale:** Validate the completed engine on the Macro DAG (`MacroGraphCanvas.tsx`), replacing the legacy unstyled G6 plugin minimap and verifying parity across both 2D Plan DAG and Macro views.  
**Delivers:** `G6ViewportDriver`, integration into `MacroGraphCanvas.tsx`, verification suite across 100+ node macro graphs, and visual regression tests across active themes.  
**Addresses:** Multi-engine compatibility, full macro situational awareness.  
**Avoids:** Dual-engine architectural divergence (Pitfall 5).

---

### Phase Ordering Rationale

- **Math First (Phase 1):** Eliminates guesswork from coordinate transformations before touching rendering code.
- **Sync Architecture Before Rendering (Phase 2):** Prevents building UI on top of buggy or jittery event dispatchers.
- **Canvas Radar Isolated From Viewfinder (Phase 3 & 4):** Ensures the two-layer architecture (static canvas behind, interactive DOM viewfinder in front) is strictly preserved.
- **Macro Engine Last (Phase 5):** React Flow provides a faster initial iteration loop; extending to AntV G6 verifies that the `IViewportDriver` abstraction is truly engine-agnostic.

### Research Flags

- **Phases needing deeper research during planning:**
  - None. The APIs for `@xyflow/react` v12, `@antv/g6` v5, HTML5 Canvas 2D, and Pointer Events have been inspected and confirmed in the local workspace.
- **Phases with standard patterns (skip research-phase):**
  - **Phase 1, Phase 2, Phase 3, Phase 4, Phase 5:** All use established browser standards and verified internal APIs.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Zero new dependencies; verified `@xyflow/react` v12.12.1 and `@antv/g6` v5.1.1 runtime APIs in `node_modules`. |
| Features | HIGH | Table stakes, differentiators, and anti-features benchmarked against Figma, Unreal Engine, and React Flow. |
| Architecture | HIGH | Clear mathematical formulation and RAF decoupled sync architecture documented with explicit data flows. |
| Pitfalls | HIGH | All critical failure modes (feedback loops, coordinate skew, Pointer capture loss, Retina blur) cataloged with mitigations. |

**Overall confidence:** HIGH

### Gaps to Address

- **G6 v5 Coordinate Convention Verification:** G6 v5's viewport methods (`translateTo`, `zoomTo`, `getView`) operate smoothly, but matrix origin differences relative to container padding must be verified during Phase 5 execution.
- **Audio Telemetry Hooks:** Audio dispatch cues (`playBlip`, `playClick`) on graph boundary hit should be integrated as an optional polish item without blocking core navigation.

---

## Sources

### Primary (HIGH confidence)
- `@xyflow/react` v12.12.1 runtime package & typings: `node_modules/@xyflow/react/dist/esm/index.js`
- `@antv/g6` v5.1.1 runtime package & plugin architecture: `node_modules/@antv/g6/dist/g6.min.js`
- `gsd-viz` local morphology primitives: `packages/web/src/components/ui/morph/` (`CadCrosshairs.tsx`, `ChamferCard.tsx`, `HudFrame.tsx`)
- `gsd-viz` local theme system contracts: `packages/web/src/components/theme/theme-types.ts`
- W3C Pointer Events Level 3 Specification (`setPointerCapture`)
- MDN Web Docs: HTML Canvas 2D Context & High-DPI Scaling

---
*Research completed: 2026-11-25*  
*Ready for roadmap: yes*
