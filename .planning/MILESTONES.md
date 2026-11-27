# Milestones

## v1.6 Dynamic Canvas Viewport & Graph Minimap Engine (Shipped: 2026-11-27)

**Phases completed:** 5 phases, 10 plans, 0 tasks

**Key accomplishments:**
- 2026-11-27
- 2026-11-27

---

## v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine (Shipped: 2026-11-25)

**Phases completed:** 5 phases, 10 plans, 0 tasks

**Key accomplishments:**
- (none recorded)

---

## v1.4 — Morphological Theme Engine & Structural Component Geometry (Shipped: 2026-11-24)

- **Status:** Complete (Verified)
- **Closeout Type:** verified_closeout
- **Phases:** 5 / 5 complete (12 / 12 plans executed and verified)
- **Requirements Coverage:** 15 / 15 requirements delivered (100%)
- **Test Suite:** 184 / 184 tests passing in web workspace, 250+ in monorepo (0 failures, 0 skips)
- **Production Build:** Clean (`tsc -b && vite build` built in 12.03s, 0 errors)
- **Key Deliverables:**
  - Morphological Token Engine & Root `data-geometry` Cascade across all 11 themes (`standard`, `chamfered`, `technical`, `cad`)
  - CSS Custom Geometry Properties (`--theme-clip-cut`, safe padding slots, border widths) with zero layout shifts
  - Polymorphic Structural Primitives Suite (`packages/web/src/components/ui/morph/`):
    - `PolygonTab`: 45° asymmetric cut tabs with status notches and neon pips
    - `ChamferCard`: Twin-layer nested inset border stack for continuous 1px/2px borders
    - `MechanicalToggle`: Skeuomorphic 3D rocker switch with perspective tilt, knurled grip, and LED lamp
    - `HudFrame`: Monospace corner brackets (`┌ ┘`), dimension ticks, and CAD grid
    - `CadCrosshairs`: 24px precision CAD drafting crosshairs with non-scaling strokes
    - `DiagnosticCallout`: 45° dogleg dashed leader line with formatted register address badge
  - Telemetry Audio Engine Hardening: 4-voice concurrency limiter, 5ms exponential oldest-voice stealing, native `osc.onended` lifecycle disconnection, 60ms hover debouncing, and synchronized `switch_press` / `switch_release` profiles
  - Pervasive Shell Adoption: Unified `ViewModeTabs.tsx` across 11 views, `PlanInspectorDrawer` and `BottomTelemetryBar` morphing
  - Decoupled Visual Shell Pattern for Modals (`HealthStationModal`, `CommandPalette`, `CreatePhaseModal`) preventing popover/menu clipping
  - Interactive Geometry Preview Station in `ThemeSelector.tsx`
  - Automated WCAG 2.4.7/2.4.13 non-rectangular focus contrast and WCAG 2.2 target size audits

**Artifacts Archived:**
- [.planning/v1.4-MILESTONE-AUDIT.md](v1.4-MILESTONE-AUDIT.md)

---

## v1.0 — Initial Release (Shipped: 2026-11-10)

- **Status:** Complete (Verified)
- **Closeout Type:** verified_closeout
- **Phases:** 9 / 9 complete (27 / 27 plans executed and verified)
- **Requirements Coverage:** 37 / 37 requirements delivered (100%)
- **Test Suite:** 188 / 188 tests passing
- **Code Changes:** 238 files changed, 40,007 insertions across 133 commits
- **Key Deliverables:**
  - Fastify SSE server with path sandboxing and resilient AST parsers
  - React Flow 2D Plan DAG with Dagre auto-layout and debounced file watcher
  - Temporal views: Kanban board, CPM critical path Gantt, workload matrix
  - AntV G6 v5 Macro DAG, global Cmd+K palette, Tree & List views
  - 5 bespoke aesthetic themes & dual Operate/Read UX modes
  - Graph analytics: Tarjan SCC cycles, Brandes centrality, drift detection
  - Out-of-band sidecar SQLite database for comments and annotations (zero .planning mutation)
  - 3D Spatial Universe WebGL cosmos with Web Worker force physics simulation
  - Production multi-stage Docker container with :ro workspace mount and volume persistence

**Artifacts Archived:**
- [.planning/milestones/v1.0-ROADMAP.md](milestones/v1.0-ROADMAP.md)
- [.planning/milestones/v1.0-REQUIREMENTS.md](milestones/v1.0-REQUIREMENTS.md)
- [.planning/v1.0-MILESTONE-AUDIT.md](v1.0-MILESTONE-AUDIT.md)

## v1.1 — Multi-Repo Hub & Wipeout Geometry Theme Engine (Shipped: 2026-11-24)

- **Status:** Complete (Verified)
- **Closeout Type:** verified_closeout
- **Phases:** 6 / 6 complete (11 / 11 plans executed and verified)
- **Requirements Coverage:** 21 / 21 requirements delivered (100%)
- **Test Suite:** 162 / 162 tests passing
- **Code Changes:** 45 files changed across 24 commits
- **Key Deliverables:**
  - Multi-Project Root Scanner API & Dynamic Workspace Manager
  - Multi-Project Fleet Overview command dashboard
  - Geometric structural styling token engine
  - Wipeout AG-Racing component suite & full Telemetry layout shell
  - Dual-mode `wipeout_light` and high-contrast `wipeout_dark`

**Artifacts Archived:**
- [.planning/milestones/v1.1-ROADMAP.md](milestones/v1.1-ROADMAP.md)
- [.planning/milestones/v1.1-REQUIREMENTS.md](milestones/v1.1-REQUIREMENTS.md)
- [.planning/v1.1-MILESTONE-AUDIT.md](v1.1-MILESTONE-AUDIT.md)

---

## v1.2 — Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine (Shipped: 2026-11-24)

- **Status:** Complete (Verified)
- **Closeout Type:** verified_closeout
- **Phases:** 4 / 4 complete (5 / 5 plans executed and verified)
- **Requirements Coverage:** 17 / 17 requirements delivered (100%)
- **Test Suite:** 183 / 183 tests passing
- **Code Changes:** 25 files changed across 12 commits (+2,276 lines)
- **Key Deliverables:**
  - Unified `MasterLayout.tsx` shell removing bifurcated layout branches
  - Universal view mode navigation across all 10 views (`fleet`, `graph`, `3d`, `macro`, `grid`, `kanban`, `gantt`, `workload`, `tree`, `list`)
  - Universal Plan/Vessel HUD Inspector drawer (`PlanInspectorDrawer.tsx`) toggleable via `[Tab]`
  - Universal bottom telemetry status strip (`BottomTelemetryBar.tsx`) with real-time SSE stream status and hotkeys
  - Architectural Blueprint CAD theme (`blueprint_cad`) with 24px drafting grid and `CadCrosshairs.tsx`
  - Tokyo Cyberpunk Geometric Theme Trilogy (`tokyo_shinjuku`, `tokyo_akihabara`, `tokyo_ginza`) with `TokyoTelemetryBadge.tsx`
  - Analog synthwave Web Audio synthesizer with detuned dual oscillators, filter sweeps, contextual cues, and localStorage persistence

**Artifacts Archived:**
- [.planning/milestones/v1.2-ROADMAP.md](milestones/v1.2-ROADMAP.md)
- [.planning/milestones/v1.2-REQUIREMENTS.md](milestones/v1.2-REQUIREMENTS.md)
- [.planning/v1.2-MILESTONE-AUDIT.md](v1.2-MILESTONE-AUDIT.md)

---
