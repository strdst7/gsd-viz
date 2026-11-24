# Roadmap: gsd-viz

## Milestones

- ✅ **v1.0 Baseline Visual Management Station** - Phases 1-9 (shipped 2026-11-10)
- ✅ **v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine** - Phases 10-15 (shipped 2026-11-24)
- ✅ **v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine** - Phases 16-19 (shipped 2026-11-24)
- ✅ **v1.3 Poly-Harness Command Center, Health Station & Workflow Bridge** - Phases 20-23 (shipped 2026-11-24)
- 🚧 **v1.4 Morphological Theme Engine & Structural Component Geometry** - Phases 24-28 (in progress)
- 📋 **v1.5 Real-time Collaboration & Dynamic Canvas Navigation** - Future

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

### 🚧 Milestone v1.4: Morphological Theme Engine & Structural Component Geometry

**Milestone Goal:** Transform `gsd-viz` from color-token switching into a true physical and morphological design system across all 11 themes with zero new runtime dependencies. Introduce responsive polygon cuts, razor-sharp twin-layer borders, skeuomorphic mechanical switches, and precision CAD calipers while strictly preventing layout shifts, visual clipping artifacts, and accessibility regressions.

- [x] **Phase 24: Morphological Token Engine & CSS Geometry Foundation** - Root data-geometry cascade, CSS custom properties, and zero-CLS spatial envelopes
- [x] **Phase 25: Polymorphic Structural Primitives Suite** - Asymmetric cut tabs, twin-layer chamfer cards, 3D mechanical toggles, HUD frames, and callouts
- [x] **Phase 26: Telemetry Audio Engine Hardening & Tactile Synchronization** - Debounced Web Audio synthesis, 4-voice polyphony limit, and mechanical actuation synchronization
- [x] **Phase 27: Pervasive Shell & View-Mode Component Adoption** - Shell-wide primitive migration across header, drawers, telemetry bar, and modals with decoupled visual backgrounds
- [x] **Phase 28: Geometry Preview Station & Comprehensive Verification** - Live interactive geometry testbench in ThemeSelector, automated WCAG focus/contrast validation, and cross-browser audits

---

## Phase Details

### Phase 24: Morphological Token Engine & CSS Geometry Foundation
**Goal**: Establish the root morphological theme architecture and CSS custom properties so that structural geometry is decoupled from color tokens without inducing layout shifts.
**Depends on**: Phase 23
**Requirements**: REQ-GEO-01, REQ-GEO-02, REQ-GEO-03
**Success Criteria** (what must be TRUE):
  1. Switching between any of the 11 themes immediately updates the `data-geometry` attribute on `<html>` to its mapped profile (`standard`, `chamfered`, `technical`, or `cad`).
  2. CSS variables for polygon cuts (`--theme-clip-cut`), border widths, safe padding slots, and corner bracket display resolve dynamically under each `data-geometry` scope in `index.css`.
  3. Rapidly toggling between themes with contrasting geometries causes zero Cumulative Layout Shift (CLS) on top-level navigation and layout headers, preserving invariant height envelopes (`h-14`, `h-10`).
**Plans**: 2 plans
Plans:
- [x] 24-01-PLAN.md — Morphological Token Engine & Dynamic Root Cascade
- [x] 24-02-PLAN.md — Spatial Layout Bounding Envelopes & Zero-CLS Stabilization
**UI hint**: yes

### Phase 25: Polymorphic Structural Primitives Suite
**Goal**: Deliver a standalone, reusable suite of non-rectangular geometric UI components in `packages/web/src/components/ui/morph/` with continuous borders, 3D tactile controls, and accessible focus rings.
**Depends on**: Phase 24
**Requirements**: REQ-PRIM-01, REQ-PRIM-02, REQ-PRIM-03, REQ-PRIM-04, REQ-PRIM-05
**Success Criteria** (what must be TRUE):
  1. `PolygonTab` renders responsive 45° asymmetric cut tabs with status notches and active pips that cleanly wrap and support keyboard focus rings matching the polygon contour.
  2. `ChamferCard` displays crisp, continuous 1px/2px borders along angled chamfered corners across arbitrary aspect ratios using twin-layer nested clipping without blurry SVG artifacts.
  3. `MechanicalToggle` operates with realistic 3D beveled rocker perspective, knurled grip textures, glowing LED jewel indicator, and tactile pointer-down displacement while preserving standard `<button role="switch">` accessibility semantics.
  4. `HudFrame` and `CadCrosshairs` render precise corner brackets (`┌ ┘`), crosshair calipers, and dimension ticks when placed in Technical or CAD theme contexts.
  5. `DiagnosticCallout` renders 45° angled leader lines connecting targeted UI anchors to floating telemetry status badges with formatted register addresses.
**Plans**: 3 plans
Plans:
- [x] 25-01-PLAN.md — ChamferCard & PolygonTab Structural Primitives
- [x] 25-02-PLAN.md — Skeuomorphic 3D Mechanical Rocker Toggle
- [x] 25-03-PLAN.md — HUD Framing, CAD Crosshairs & Diagnostic Callouts
**UI hint**: yes

### Phase 26: Telemetry Audio Engine Hardening & Tactile Synchronization
**Goal**: Harden the Web Audio telemetry engine against rapid event spamming and memory leaks while synchronizing dual-tone mechanical actuation with the new toggle controls.
**Depends on**: Phase 25
**Requirements**: REQ-AUD-01, REQ-AUD-02
**Success Criteria** (what must be TRUE):
  1. Rapidly hovering across dense tab bars and interactive controls triggers throttled hover audio (maximum 1 per 60ms) and caps active synthesizer voices to at most 4 concurrent nodes without audio crackle or garbage collection pauses.
  2. All audio synthesizer oscillators and gain nodes self-terminate using native `osc.onended` callbacks upon sound completion, producing zero memory leakage over sustained navigation sessions.
  3. Pressing and releasing `MechanicalToggle` produces sub-16ms dual-tone acoustic feedback: an immediate mechanical relay strike on `pointerdown` and a distinct tactile latch release on `pointerup`.
**Plans**: 2 plans
Plans:
- [x] 26-01-PLAN.md — 4-Voice Concurrency Limiting, Oldest-Voice Stealing & Hover Debounce
- [x] 26-02-PLAN.md — Dual-Tone Mechanical Switch Profiles & Tactile Synchronization
**UI hint**: yes

### Phase 27: Pervasive Shell & View-Mode Component Adoption
**Goal**: Systematically integrate the morphological primitives across the entire application shell, removing legacy theme-specific conditional branches and preventing clipping of menus and popovers.
**Depends on**: Phase 26
**Requirements**: REQ-SHL-01, REQ-SHL-02, REQ-SHL-03
**Success Criteria** (what must be TRUE):
  1. Header navigation (`ViewModeTabs.tsx`) renders using `PolygonTab` across all 10 view modes without any hardcoded `if (theme.startsWith('wipeout'))` checks.
  2. `PlanInspectorDrawer` and `BottomTelemetryBar` render with responsive chamfered borders (`ChamferCard`) and HUD corner brackets (`HudFrame`) that adapt to the active geometry family.
  3. Application modals (`HealthStationModal`, `CommandPalette`, `CreatePhaseModal`) feature decoupled visual background shells such that dropdown menus, tooltips, and popovers are never clipped by parent `clip-path` boundaries.
**Plans**: 3 plans
Plans:
- [x] 27-01-PLAN.md — Unified Navigation Bar Refactoring with PolygonTab
- [x] 27-02-PLAN.md — Drawer & Telemetry Bar Structural Primitives Integration
- [x] 27-03-PLAN.md — Decoupled Visual Shell Pattern for Modals & Dialogs
**UI hint**: yes

### Phase 28: Geometry Preview Station & Comprehensive Verification
**Goal**: Provide an interactive Geometry Preview Station in `ThemeSelector.tsx` and verify cross-browser rendering, accessibility compliance, and non-rectangular focus appearance.
**Depends on**: Phase 27
**Requirements**: REQ-STN-01, REQ-STN-02
**Success Criteria** (what must be TRUE):
  1. Users can open an interactive Geometry Preview Station in `ThemeSelector.tsx` to preview all live morph primitives (`PolygonTab`, `ChamferCard`, `MechanicalToggle`, `HudFrame`, `DiagnosticCallout`), test rocker switch actuation, and toggle geometry profiles in real time.
  2. Automated test suites pass verifying that non-rectangular `:focus-visible` pseudo-element rings meet WCAG 2.4.7/2.4.13 visibility requirements (≥ 3:1 contrast against background).
  3. Automated accessibility tests confirm all interactive morphological controls satisfy WCAG 2.2 target size requirements (minimum 24x24 CSS pixels) and switch ARIA states (`aria-checked`).
**Plans**: 2 plans
Plans:
- [x] 28-01-PLAN.md — Interactive Geometry Preview Station Component & ThemeSelector Integration
- [x] 28-02-PLAN.md — Comprehensive WCAG 2.2 Target Size, ARIA & Non-Rectangular Focus Ring Automated Audits
**UI hint**: yes

---

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|---|---|---|---|---|
| 24. Morphological Token Engine & CSS Geometry Foundation | v1.4 | 2/2 | Completed | Nov 24, 2026 |
| 25. Polymorphic Structural Primitives Suite | v1.4 | 3/3 | Completed | Nov 24, 2026 |
| 26. Telemetry Audio Engine Hardening & Tactile Synchronization | v1.4 | 2/2 | Completed | Nov 24, 2026 |
| 27. Pervasive Shell & View-Mode Component Adoption | v1.4 | 3/3 | Completed | Nov 24, 2026 |
| 28. Geometry Preview Station & Comprehensive Verification | v1.4 | 2/2 | Completed | Nov 24, 2026 |
