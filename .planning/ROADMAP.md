# Roadmap: gsd-viz

## Milestones

- [x] **v1.0 Baseline Visual Management Station** — Core AST parsing, Fastify SSE streaming, interactive 2D graph DAG, temporal Kanban/Gantt/Workload, macro G6 network, 5 themes, graph analytics, and SQLite sidecar. [View Archive](file:///c:/Users/C-Fu/Documents/gsd-viz/.planning/milestones/v1.0-ROADMAP.md)
- [x] **v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine** — Multi-project recursive scanner, dynamic workspace switching, structural geometric theme engine, Wipeout AG-Racing component suite, full Wipeout Telemetry layout shell, Fleet Overview, and dual-mode `wipeout_light` / `wipeout_dark`. [View Archive](file:///c:/Users/C-Fu/Documents/gsd-viz/.planning/milestones/v1.1-ROADMAP.md)
- [ ] **v1.2 Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine** — Master shell unification, Architectural Blueprint CAD theme, Neon Tokyo theme, and synthwave Web Audio synthesizer.

---

## Milestone v1.2: Unified Shell Architecture, Geometric Themes & Telemetry Audio Engine

### Phase 16: Master Shell Unification & Functional Parity
**Goal:** Consolidate `App.tsx` layout branches into a unified master shell architecture so all views (Fleet Overview, 2D Graph, 3D Cosmos, Macro DAG, Kanban, Gantt, Workload, Tree, List), the Plan/Vessel HUD inspector drawer, and the bottom telemetry strip are available across all themes.
**Requirements:** `SHL-01`, `SHL-02`, `SHL-03`, `SHL-04`, `SHL-05`
**Deliverables:**
- Unified `App.tsx` root layout component replacing bifurcated theme branches.
- Shared `MasterLayout.tsx` orchestrating header/top bar, left phase navigation, central viewport, right HUD drawer, and bottom telemetry status.
- Harmonized view mode tabs supporting Fleet Overview alongside existing graph/temporal/list modes in all themes.
- Plan/Task Inspector HUD drawer accessible in all themes with theme-adaptive styling.
- Verification tests for layout switching and view parity.

### Phase 17: Architectural Blueprint CAD Geometric Theme
**Goal:** Design and integrate the Architectural Blueprint CAD theme with drafting grid aesthetics, CAD brackets, crosshair markings, technical precision styling, and WCAG contrast compliance.
**Requirements:** `THM-01`, `THM-02`, `THM-05`, `VER-02`
**Deliverables:**
- Register `blueprint_cad` in `theme-types.ts` and `THEMES`.
- CSS custom properties in `index.css` for drafting navy canvas (`#081220`), drafting cyan grids, accent lines, and border styles.
- CAD-style UI decorators: crosshairs, coordinate stamps, and dimension brackets.
- Contrast verification adhering to `THEME_GUIDELINE.md`.

### Phase 18: Neon Tokyo Geometric Theme
**Goal:** Design and integrate the Neon Tokyo theme with Shinjuku midnight surfaces, vibrant cyber-magenta/cyan/amber glow, geometric chamfers, and Japanese telemetry accents.
**Requirements:** `THM-03`, `THM-04`, `THM-05`, `VER-02`
**Deliverables:**
- Register `neon_tokyo` in `theme-types.ts` and `THEMES`.
- CSS custom properties in `index.css` for pitch dark canvas (`#080811`), neon pink (`#ff007f`), electric cyan (`#00f5ff`), and cyber yellow (`#ffe600`).
- Geometric chamfered boxes and cyber telemetry badges.
- Contrast and glow performance verification.

### Phase 19: Synthwave Telemetry & Web Audio Synthesizer
**Goal:** Replace basic audio clicks with a rich analog-inspired synthwave Web Audio engine, delivering contextual telemetry audio cues, chord swells, arpeggios, and volume persistence.
**Requirements:** `SNT-01`, `SNT-02`, `SNT-03`, `SNT-04`, `VER-01`, `VER-03`
**Deliverables:**
- Enhanced `telemetry-sound.ts` audio synthesis engine with dual oscillators, envelope shaping, and filter modulation.
- Contextual sound events: navigation pluck, phase change arpeggio, alert sweep, and task victory chord swell.
- Interactive volume and mute controls in the global telemetry footer and header.
- LocalStorage persistence for user audio preferences.
- Automated tests verifying synthesizer initialization, mute state, and non-blocking playback.
