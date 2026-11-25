# Roadmap: gsd-viz

## Milestones

- ✅ **v1.0 Baseline Visual Management Station** - Phases 1-9 (shipped 2026-11-10)
- ✅ **v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine** - Phases 10-15 (shipped 2026-11-24)
- ✅ **v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine** - Phases 16-19 (shipped 2026-11-24)
- ✅ **v1.3 Poly-Harness Command Center, Health Station & Workflow Bridge** - Phases 20-23 (shipped 2026-11-24)
- ✅ **v1.4 Morphological Theme Engine & Structural Component Geometry** - Phases 24-28 (shipped 2026-11-24)
- ✅ **v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine** - Phases 29-33 (shipped 2026-11-25)
- 🚧 **v1.6 Dynamic Canvas Viewport & Graph Minimap Engine** - Phases 34-38 (in progress)

---

## Phases

<details>
<summary>✅ v1.0 Baseline Visual Management Station (Phases 1-9) - SHIPPED 2026-11-10</summary>

- [x] Phase 1: Core E2E Walking Skeleton
- [x] Phase 2: Interactive 2D Graph Visualizer Station
- [x] Phase 3: Temporal Management Views Suite
- [x] Phase 4: Macro Navigation, Palette & Context Trees
- [x] Phase 5: High-Craft Theme System & Dual Operating Modes
- [x] Phase 6: Graph Analytics, Integrity & Real-Time Sync
- [x] Phase 7: Non-Invasive Collaboration & Annotations Sidecar
- [x] Phase 8: 3D Spatial Universe Explorer
- [x] Phase 9: Production Packaging, Telemetry & Hardening

See [.planning/milestones/v1.0-ROADMAP.md](milestones/v1.0-ROADMAP.md) for full execution records.

</details>

<details>
<summary>✅ v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine (Phases 10-15) - SHIPPED 2026-11-24</summary>

- [x] Phase 10: Multi-Project Root Scanner API & Dynamic Workspace Manager
- [x] Phase 11: Multi-Project Fleet Overview Command Dashboard
- [x] Phase 12: Geometric Theme Styling Engine & Tokens
- [x] Phase 13: Wipeout AG-Racing Component Suite
- [x] Phase 14: Wipeout Telemetry Layout Shell & Navigation
- [x] Phase 15: Dual-Mode Wipeout Theme Integration & Contrast Hardening

See [.planning/milestones/v1.1-ROADMAP.md](milestones/v1.1-ROADMAP.md) for full execution records.

</details>

<details>
<summary>✅ v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine (Phases 16-19) - SHIPPED 2026-11-24</summary>

- [x] Phase 16: Master Shell Unification & Functional Parity
- [x] Phase 17: Architectural Blueprint CAD Geometric Theme
- [x] Phase 18: Neon Tokyo Geometric Theme Trilogy
- [x] Phase 19: Synthwave Telemetry & Web Audio Synthesizer

See [.planning/milestones/v1.2-ROADMAP.md](milestones/v1.2-ROADMAP.md) for full execution records.

</details>

<details>
<summary>✅ v1.3 Poly-Harness Command Center, Health Station & Workflow Bridge (Phases 20-23) - SHIPPED 2026-11-24</summary>

- [x] Phase 20: GSD Diagnostic Engine & Health Station
- [x] Phase 21: Contextual Action Command Palette & 1-Click Payload Bridge
- [x] Phase 22: Multi-Harness Flight Recorder & Git Provenance
- [x] Phase 23: Deterministic Phase & Milestone Workbench

See [.planning/milestones/v1.3-ROADMAP.md](milestones/v1.3-ROADMAP.md) for full execution records.

</details>

<details>
<summary>✅ v1.4 Morphological Theme Engine & Structural Component Geometry (Phases 24-28) - SHIPPED 2026-11-24</summary>

- [x] Phase 24: Morphological Token Engine & CSS Geometry Foundation
- [x] Phase 25: Polymorphic Structural Primitives Suite
- [x] Phase 26: Telemetry Audio Engine Hardening & Tactile Synchronization
- [x] Phase 27: Pervasive Shell & View-Mode Component Adoption
- [x] Phase 28: Geometry Preview Station & Comprehensive Verification

See [.planning/milestones/v1.4-ROADMAP.md](milestones/v1.4-ROADMAP.md) for full execution records.

</details>

<details>
<summary>✅ v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine (Phases 29-33) - SHIPPED 2026-11-25</summary>

- [x] Phase 29: Morphological Geometry Engine Expansion & Primitive Upgrades
- [x] Phase 30: Authentic Thematic Refactoring of Existing Themes
- [x] Phase 31: Fleet Expansion — Six New Authentic Themes from Sample Themes
- [x] Phase 32: Bespoke Themed UI Controls & Tactile Elements
- [x] Phase 33: Geometry Preview Station Upgrade, Contrast & Comprehensive Verification

</details>

---

### 🚧 Milestone v1.6: Dynamic Canvas Viewport & Graph Minimap Engine

**Milestone Goal:** Provide responsive, hardware-accelerated canvas minimap navigation, viewport tracking, and interactive spatial controls across both 2D Plan DAG (React Flow) and Macro DAG (AntV G6) views in `gsd-viz`.

- [x] **Phase 34: Spatial Projection & Pure Viewport Math Matrix** - Mathematically verified bounding box and coordinate projection engine (`worldToMinimap`, `minimapToWorld`, `calculateViewfinderRect`) preserving aspect ratio with negative coordinate support.
- [x] **Phase 35: Viewport Driver Abstraction & Bidirectional 60 FPS Sync** - Unified `IViewportDriver` contract, `ReactFlowViewportDriver`, click-to-pan, wheel zoom, and RAF-decoupled bidirectional sync with concurrency lock.
- [ ] **Phase 36: Dense Graph Canvas 2D Radar Engine & High-DPI Scaling** - Sub-2ms Canvas 2D batch rasterizer for 100+ nodes, mini radar status glyphs, dependency corridor rendering, and Retina scaling.
- [ ] **Phase 37: Thematic & Morphological Framing Shell** - Thematic and morphological framing shell (`data-geometry`: CAD, CRT, Wipeout, Rams), interactive viewfinder overlay with pointer capture, collapse/expand toggle ('M' hotkey), and audio telemetry cues.
- [ ] **Phase 38: Macro DAG (AntV G6) Integration & Poly-Engine End-to-End Verification** - `G6ViewportDriver` implementation, Macro DAG integration replacing legacy unstyled plugin, 100+ node stress testing, and cross-theme visual regression verification.

---

## Phase Details

### Phase 34: Spatial Projection & Pure Viewport Math Matrix
**Goal**: Deliver a pure, fully tested mathematical projection matrix that computes dynamic graph world bounding boxes, handles negative coordinate offsets without clipping, and translates coordinates bidirectionally between world space and minimap local pixels while strictly preserving aspect ratio.
**Depends on**: Phase 33
**Requirements**: COORD-01, COORD-02
**Success Criteria** (what must be TRUE):
  1. Unit tests verify `computeGraphBounds` calculates accurate bounding envelopes for both positive and negative/displaced Dagre/force coordinates with configured safety margins.
  2. `worldToMinimap` and `minimapToWorld` transform coordinates bidirectionally with zero coordinate skew or aspect ratio distortion across varying minimap aspect ratios.
  3. `calculateViewfinderRect` clamps and dimensions the viewfinder rectangle correctly against the current canvas zoom scale and camera offset without out-of-bounds coordinate overflow.
**Plans**: 2 plans

Plans:
- [x] 34-01-PLAN.md — Spatial & Viewport Data Types & Graph World Bounds Calculation
- [x] 34-02-PLAN.md — Bidirectional Coordinate Matrix, Viewfinder Derivation & Unit Test Suite

### Phase 35: Viewport Driver Abstraction & Bidirectional 60 FPS Sync
**Goal**: Establish a unified `IViewportDriver` interface with concrete `ReactFlowViewportDriver` implementation, decoupling viewport dragging from React state via `requestAnimationFrame` and an interaction source lock to guarantee fluid 60 FPS bidirectional camera synchronization with zero event feedback loops.
**Depends on**: Phase 34
**Requirements**: SYNC-01, SYNC-02, SYNC-03, SYNC-04
**Success Criteria** (what must be TRUE):
  1. Main canvas panning immediately and smoothly translates the minimap viewfinder box at 60 FPS.
  2. Dragging the minimap viewfinder box updates the main React Flow canvas camera without event jitter, dropped frames, or ping-pong recursive updates.
  3. Clicking any point on the minimap smoothly recenters the main canvas camera onto that corresponding graph coordinate.
  4. Scrolling the mouse wheel over the minimap zooms the main canvas centered on the hovered minimap location.
**Plans**: 2 plans completed

Plans:
- [x] 35-01-PLAN.md — IViewportDriver contract & ReactFlowViewportDriver
- [x] 35-02-PLAN.md — useViewportSync Hook & InteractiveViewfinder Component
**UI hint**: yes

### Phase 36: Dense Graph Canvas 2D Radar Engine & High-DPI Scaling
**Goal**: Deliver a high-performance Canvas 2D batch rasterizer that downscales 100+ node graphs into micro geometric primitives and high-contrast status glyphs under 2ms per frame, crisp on high-DPI Retina screens.
**Depends on**: Phase 35
**Requirements**: RADAR-01, RADAR-02, RADAR-03
**Success Criteria** (what must be TRUE):
  1. User can navigate dense 100+ node graphs with the minimap maintaining <2ms rasterization frame times, rendering independently from main canvas viewport drags.
  2. Plan node statuses are immediately identifiable in the minimap via high-contrast status glyphs (completed green, active pulsing ring, blocked red, pending muted).
  3. Minimap canvas renders sharp, crisp lines and glyphs on high-DPI displays without blurriness by applying `window.devicePixelRatio` scaling.
**Plans**: TBD
**UI hint**: yes

### Phase 37: Thematic & Morphological Framing Shell
**Goal**: Wrap the minimap in a polymorphic morphological shell matching active theme geometries (`data-geometry`: CAD crosshairs, CRT scanlines/tint, Wipeout chamfers, Dieter Rams tactile bezels) with full keyboard toggleability ('M') and tactile audio telemetry feedback.
**Depends on**: Phase 36
**Requirements**: THEME-01, THEME-02, THEME-03
**Success Criteria** (what must be TRUE):
  1. Minimap container and viewfinder border visually transform to match active theme geometry profiles (chamfered cuts, CAD corner calipers, CRT scanline glow, Dieter Rams orange borders) with zero clipping or layout shift.
  2. User can toggle, dock, or collapse the minimap instantly using the 'M' keyboard shortcut or the header control button.
  3. User hears subtle telemetry audio cues (blip/click) when snapping to graph boundaries or recentering via minimap click.
**Plans**: TBD
**UI hint**: yes

### Phase 38: Macro DAG (AntV G6) Integration & Poly-Engine End-to-End Verification
**Goal**: Integrate the unified minimap engine into the Macro DAG (`MacroGraphCanvas.tsx`) via `G6ViewportDriver`, replacing the legacy unstyled G6 plugin, and verify end-to-end performance and visual consistency across all views and themes.
**Depends on**: Phase 37
**Requirements**: None (Validates and completes poly-engine integration across SYNC-04, COORD-01, RADAR-01, THEME-01)
**Success Criteria** (what must be TRUE):
  1. Macro DAG view in `MacroGraphCanvas.tsx` renders the new unified minimap with full click-to-pan, dragging, and radar node status indicators.
  2. Switching between 2D Plan DAG (`@xyflow/react`) and Macro DAG (`@antv/g6`) maintains identical minimap interaction ergonomics, shortcuts, and styling.
  3. Automated end-to-end test suite validates smooth navigation, memory stability, and zero visual regressions across all 17 themes and 100+ node macro graphs.
**Plans**: TBD
**UI hint**: yes

---

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|---|---|---|---|---|
| 29. Morphological Geometry Engine Expansion & Primitive Upgrades | v1.5 | 2/2 | Complete | 2026-11-25 |
| 30. Authentic Thematic Refactoring of Existing Themes | v1.5 | 2/2 | Complete | 2026-11-25 |
| 31. Fleet Expansion — Six New Authentic Themes from Sample Themes | v1.5 | 2/2 | Complete | 2026-11-25 |
| 32. Bespoke Themed UI Controls & Tactile Elements | v1.5 | 2/2 | Complete | 2026-11-25 |
| 33. Geometry Preview Station Upgrade, Contrast & Comprehensive Verification | v1.5 | 2/2 | Complete | 2026-11-25 |
| 34. Spatial Projection & Pure Viewport Math Matrix | v1.6 | 0/2 | Not started | - |
| 35. Viewport Driver Abstraction & Bidirectional 60 FPS Sync | v1.6 | 0/2 | Not started | - |
| 36. Dense Graph Canvas 2D Radar Engine & High-DPI Scaling | v1.6 | 0/2 | Not started | - |
| 37. Thematic & Morphological Framing Shell | v1.6 | 0/2 | Not started | - |
| 38. Macro DAG (AntV G6) Integration & Poly-Engine End-to-End Verification | v1.6 | 0/2 | Not started | - |
