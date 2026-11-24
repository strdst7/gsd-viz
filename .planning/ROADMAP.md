# Roadmap: gsd-viz

## Milestones

- ✅ **v1.0 Baseline Visual Management Station** - Phases 1-9 (shipped 2026-11-10)
- ✅ **v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine** - Phases 10-15 (shipped 2026-11-24)
- ✅ **v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine** - Phases 16-19 (shipped 2026-11-24)
- ✅ **v1.3 Poly-Harness Command Center, Health Station & Workflow Bridge** - Phases 20-23 (shipped 2026-11-24)
- ✅ **v1.4 Morphological Theme Engine & Structural Component Geometry** - Phases 24-28 (shipped 2026-11-24)
- ✅ **v1.5 Authentic Thematic Morphologies & Expanded UI Style Engine** - Phases 29-33 (shipped 2026-11-25)
- 📋 **v1.6 Real-time Collaboration & Dynamic Canvas Navigation** - Future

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

---

### 🚧 Milestone v1.5: Authentic Thematic Morphologies & Expanded UI Style Engine

**Milestone Goal:** Transform the visual appearance and structural component geometries across `gsd-viz` so every theme authentically embodies its namesake and origin from `sample_themes`. Expand the morphological token engine with new geometry profiles, refactor existing themes to match their true visual signatures (CRT scanlines, cyberpunk notches, editorial serif stamps, CAD precision drafting), integrate 6 new authentic themes directly inspired by `sample_themes`, introduce bespoke themed UI controls (VU meters, audit stamps, chevron tickers, rocker switches), and upgrade the Theme Preview Station with comprehensive accessibility and contrast verification.

- [x] **Phase 29: Morphological Geometry Engine Expansion & Primitive Upgrades** - Support expanded ThemeGeometryTypes (`crt`, `cyberpunk`, `editorial`, `motif`, `monolithic`, `tactile`, `scada`, `industrial`), custom clip-paths, borders, scanlines, and zero-CLS primitive upgrades. (completed 2026-11-25)
- [x] **Phase 30: Authentic Thematic Refactoring of Existing Themes** - Overhaul `cyberpunk`, `terminal`, `paper`, `blueprint_cad`, `wipeout_light`, `wipeout_dark`, and `tokyo_*` to match their exact sample origins. (completed 2026-11-25)
- [x] **Phase 31: Fleet Expansion — Six New Authentic Themes from Sample Themes** - Implement and register `imperial_bridge`, `sgi_irix`, `dieter_rams`, `scada_defense`, `analog_audio`, and `plc_factory`. (completed 2026-11-25)
- [x] **Phase 32: Bespoke Themed UI Controls & Tactile Elements** - Build specialized interactive themed controls (`VuMeter`, `AuditStampBadge`, `ChevronTicker`, `SpeakerGrille`, `RockerSwitch`). (completed 2026-11-25)
- [x] **Phase 33: Geometry Preview Station Upgrade, Contrast & Comprehensive Verification** - Upgrade preview station for all 17 themes, run WCAG 2.2 AA contrast tests, CLS stability audits, and end-to-end theme switching test suites. (completed 2026-11-25)

---

## Phase Details

### Phase 29: Morphological Geometry Engine Expansion & Primitive Upgrades
**Goal**: Expand `ThemeGeometryType` and CSS custom properties to support rich morphology types (`crt`, `cyberpunk`, `editorial`, `motif`, `monolithic`, `tactile`, `scada`, `industrial`), and upgrade `ChamferCard`, `PolygonTab`, and `HudFrame` to support these geometries with CLS = 0.
**Depends on**: Phase 28
**Requirements**: REQ-MORPH-01, REQ-MORPH-02, REQ-MORPH-03
**Success Criteria** (what must be TRUE):
  1. `ThemeGeometryType` includes the full morphology palette, and root `data-geometry` accurately cascades to `<html>`.
  2. CSS variables for custom clip-paths, borders, CRT scanlines, and screen curvature resolve dynamically under each `data-geometry` scope in `index.css`.
  3. `ChamferCard`, `PolygonTab`, and `HudFrame` seamlessly adapt their internal rendering (3D bevels, notches, CRT frames, asymmetric monolith chamfers) without layout shifts or text clipping.
**Plans**: 2/2 plans complete
**UI hint**: yes

### Phase 30: Authentic Thematic Refactoring of Existing Themes
**Goal**: Overhaul existing themes (`cyberpunk`, `terminal`, `paper`, `blueprint_cad`, `wipeout_light`, `wipeout_dark`, `tokyo_*`) so they display the exact styling, typography, CRT effects, notches, rules, and colors from their origin files in `sample_themes`.
**Depends on**: Phase 29
**Requirements**: REQ-STYLE-01, REQ-STYLE-02, REQ-STYLE-03, REQ-STYLE-04, REQ-STYLE-05
**Success Criteria** (what must be TRUE):
  1. `cyberpunk` renders dual-angle 45° notch slots, neon cyan/magenta tier frames, and `JetBrains Mono` / `Space Mono` typography.
  2. `terminal` renders authentic CRT phosphor green aesthetics with scanline overlay, glowing text-shadow, convex screen vignette, and `VT323` / `Chivo Mono` typography.
  3. `paper` renders authentic editorial publication aesthetics with `Newsreader` serif headlines, warm ivory canvas, hairline dividers, and forensic audit stamps.
  4. `blueprint_cad` and `blueprint` render authentic ISO CAD drafting spec-sheet aesthetics with 24px precision grid, cyan drafting lines, crosshair calipers, and drawing title blocks.
  5. `wipeout_light`, `wipeout_dark`, and Tokyo themes adhere 100% to their AG-racing and neon origins.
**Plans**: 2/2 plans complete
**UI hint**: yes

### Phase 31: Fleet Expansion — Six New Authentic Themes from Sample Themes
**Goal**: Implement and register 6 brand new authentic themes (`imperial_bridge`, `sgi_irix`, `dieter_rams`, `scada_defense`, `analog_audio`, `plc_factory`) into `theme-types.ts`, `index.css`, and application state.
**Depends on**: Phase 30
**Requirements**: REQ-THEME-01, REQ-THEME-02, REQ-THEME-03, REQ-THEME-04, REQ-THEME-05, REQ-THEME-06
**Success Criteria** (what must be TRUE):
  1. All 6 new themes are fully registered in `theme-types.ts`, `THEMES`, `VALID_THEMES`, and the theme selector UI.
  2. Each new theme features complete CSS custom token definitions in `index.css` matching the color palette, fonts, and geometry of its sample file.
  3. Users can switch between all 17 themes seamlessly without runtime errors or missing CSS properties.
**Plans**: 2/2 plans complete
**UI hint**: yes

### Phase 32: Bespoke Themed UI Controls & Tactile Elements
**Goal**: Build specialized interactive themed controls (`VuMeter`, `AuditStampBadge`, `ChevronTicker`, `SpeakerGrille`, `RockerSwitch`) to bring physical tactile flavor to the specialized themes.
**Depends on**: Phase 31
**Requirements**: REQ-CTRL-01, REQ-CTRL-02, REQ-CTRL-03, REQ-CTRL-04
**Success Criteria** (what must be TRUE):
  1. `AnalogMeter` / `VuMeter` provides realistic needle deflection and LED peak bars for audio and telemetry themes.
  2. `AuditStampBadge` renders rotated ink/wax stamp seals for editorial and paper themes.
  3. `ChevronTicker` / `StatusTrack` renders repeating glyph tracks for military and imperial bridge tactical consoles.
  4. `SpeakerGrille` and `RockerSwitch` provide authentic Dieter Rams industrial appliance tactile styling.
**Plans**: 2/2 plans complete
**UI hint**: yes

### Phase 33: Geometry Preview Station Upgrade, Contrast & Comprehensive Verification
**Goal**: Upgrade `GeometryPreviewStation` and `ThemeSelector` for all 17 themes, run WCAG 2.2 AA contrast tests, CLS stability audits, and end-to-end theme switching test suites.
**Depends on**: Phase 32
**Requirements**: REQ-PREV-01, REQ-PREV-02, REQ-PREV-03
**Success Criteria** (what must be TRUE):
  1. `GeometryPreviewStation` showcases all 17 themes and morphology profiles with interactive controls to preview components and tactile widgets.
  2. Automated test suites pass verifying WCAG 2.2 AA contrast compliance (>4.5:1 for body text, >3:1 for large text/borders) across all 17 themes.
  3. Automated CLS tests verify zero layout shift when cycling rapidly through all themes and geometry profiles.
**Plans**: 2/2 plans complete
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
| 29. Morphological Geometry Engine Expansion & Primitive Upgrades | v1.5 | 2/2 | Complete    | 2026-11-25 |
| 30. Authentic Thematic Refactoring of Existing Themes | v1.5 | 2/2 | Complete    | 2026-11-25 |
| 31. Fleet Expansion — Six New Authentic Themes from Sample Themes | v1.5 | 2/2 | Complete    | 2026-11-25 |
| 32. Bespoke Themed UI Controls & Tactile Elements | v1.5 | 2/2 | Complete    | 2026-11-25 |
| 33. Geometry Preview Station Upgrade, Contrast & Comprehensive Verification | v1.5 | 2/2 | Complete | 2026-11-25 |
