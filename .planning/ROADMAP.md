# Roadmap: gsd-viz

## Milestones

- ✅ **v1.0 Baseline Visual Management Station** - Phases 1-9 (shipped 2026-11-10)
- ✅ **v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine** - Phases 10-15 (shipped 2026-11-24)
- ✅ **v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine** - Phases 16-19 (shipped 2026-11-24)
- ✅ **v1.3 Poly-Harness Command Center, Health Station & Workflow Bridge** - Phases 20-23 (shipped 2026-11-24)
- ✅ **v1.4 Morphological Theme Engine & Structural Component Geometry** - Phases 24-28 (shipped 2026-11-24)
- ✅ **v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine** - Phases 29-33 (shipped 2026-11-25)
- ✅ **v1.6 Dynamic Canvas Viewport & Graph Minimap Engine** - Phases 34-38 (shipped 2026-11-27)
- 🟡 **v2.0 Modular Graph Micro-Architecture & Universal Design Invariant Engine** - Phases 39-43 (in planning)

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

See [.planning/milestones/v1.5-ROADMAP.md](milestones/v1.5-ROADMAP.md) for full execution records.

</details>

<details>
<summary>✅ v1.6 Dynamic Canvas Viewport & Graph Minimap Engine (Phases 34-38) - SHIPPED 2026-11-27</summary>

- [x] Phase 34: Spatial Projection & Pure Viewport Math Matrix
- [x] Phase 35: Viewport Driver Abstraction & Bidirectional 60 FPS Sync
- [x] Phase 36: Dense Graph Canvas 2D Radar Engine & High-DPI Scaling
- [x] Phase 37: Thematic & Morphological Framing Shell
- [x] Phase 38: Macro DAG (AntV G6) Integration & Poly-Engine End-to-End Verification

See [.planning/milestones/v1.6-ROADMAP.md](milestones/v1.6-ROADMAP.md) for full execution records.

</details>

### 🟡 v2.0 Modular Graph Micro-Architecture & Universal Design Invariant Engine (Phases 39-43)

- [x] **Phase 39: Modular Graph Plugin Architecture & Error Boundaries**
  - Define `IGraphPlugin` interface and implement central `GraphPluginRegistry`.
  - Isolate React Flow (2D Plan), AntV G6 (Macro DAG), and Three.js (3D Cosmos) into decoupled modules.
  - Wrap each graph renderer in an isolated `GraphPluginErrorBoundary` and wire dynamic registration to `ViewModeTabs.tsx` and `MasterLayout.tsx`.
- [ ] **Phase 40: Macro DAG Topology & Visual Realization Engine**
  - Implement implicit topological edge synthesis for phase sequences and milestone waves in `g6-adapter.ts`.
  - Redesign G6 nodes into high-contrast, informative Phase and Milestone card components with progress indicators and status glows.
  - Implement hierarchical rank separation in Dagre/Concentric layouts to eliminate node overlap and squished layout columns.
- [ ] **Phase 41: Universal Theme & Morphology Invariant Purge**
  - Purge all hardcoded Tailwind radius classes (`rounded-*`) from `Sidebar.tsx` and shell surfaces, migrating to `--theme-corner-radius` and morphological primitives.
  - Purge all hardcoded blue utility classes from `PlanInspectorDrawer.tsx`, `MarkdownDrawer.tsx`, and `DrawerHeader.tsx`, replacing with semantic theme tokens.
  - Enforce global typography cascade across all shell headers, sidebar items, and drawer titles.
- [ ] **Phase 42: Theme Invariant Automated Scanner & AST Verification Suite**
  - Implement automated scanner test (`test/theme-invariants.test.ts`) that asserts zero forbidden hardcoded Tailwind rounded or color utilities in shell components.
  - Add regression guards ensuring any newly introduced components strictly consume morphological tokens.
- [ ] **Phase 43: Multi-Touch & Mobile Viewport Navigation**
  - Add pinch-to-zoom and two-finger pan gesture handling to the minimap viewfinder and main graph canvases.
  - Adapt telemetry inspector drawers and sidebars for smooth touch collapse, expansion, and drag on tablets/mobile.

---

## Progress

| Milestone | Status | Shipped Date |
|---|---|---|
| v1.0 Baseline Visual Management Station | Complete | 2026-11-10 |
| v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine | Complete | 2026-11-24 |
| v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine | Complete | 2026-11-24 |
| v1.3 Poly-Harness Command Center, Health Station & Workflow Bridge | Complete | 2026-11-24 |
| v1.4 Morphological Theme Engine & Structural Component Geometry | Complete | 2026-11-24 |
| v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine | Complete | 2026-11-25 |
| v1.6 Dynamic Canvas Viewport & Graph Minimap Engine | Complete | 2026-11-27 |
| v2.0 Modular Graph Micro-Architecture & Universal Design Invariant Engine | In Planning | - |
