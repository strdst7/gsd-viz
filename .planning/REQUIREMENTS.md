# Milestone v1.1 Requirements: Multi-Repo Hub & Wipeout Geometry Theme Engine

## Requirements Matrix

### Category 1: Multi-Repo & Multi-Project Discovery (HUB)

- [x] **HUB-01**: Backend API endpoint allows scanning a specified root directory or configured path list to recursively discover all valid `.planning/` directories.
- [x] **HUB-02**: Backend extracts summary metadata for each discovered project (Project Name, core value, active milestone, phase count, current running phase, last activity).
- [x] **HUB-03**: Backend provides dynamic active project switching endpoint that safely re-binds chokidar file watchers and redirects SSE live state streams without server restarts.
- [x] **HUB-04**: Frontend provides a Fleet Overview dashboard displaying all registered projects as high-density status cards with overall progress bars and health chips.
- [x] **HUB-05**: User can input or select a workspace root path via UI dialog to discover and register new repositories instantly.

### Category 2: Structural Geometric Theme Engine (THM)

- [x] **THM-01**: Theme engine architecture expanded from color variable sets to include structural geometry tokens (`clip-path` polygon cutouts, border brackets, technical ticks, grid patterns, dot matrices, font stacks).
- [x] **THM-02**: Theme registry supports pluggable layout definitions and component decoration variants (e.g. standard rounded vs. mechanical chamfered cut-boxes).
- [x] **THM-03**: User can switch between active themes (Default Operate, Wipeout Enterprise, Blueprint, Cyberpunk) with seamless instant CSS variable and structural class re-binding.

### Category 3: Wipeout AG-Racing Design System (WIP)

- [x] **WIP-01**: Typography & Color tokens established for Wipeout Enterprise: Rajdhani, Barlow Condensed, Share Tech Mono, `--wo-red` (#ff001e), `--wo-black` (#0b0c10), `--wo-light-gray` (#e6e9ed), `--wo-blue-hud` (#002244), and `--wo-green-pass` (#0d8744).
- [x] **WIP-02**: Structural component utilities built: `.wo-cut-box` (chamfered polygon clip-path), `.hud-brackets` (corner bracket lines), `.tech-border-corners` (bracket text symbols), `.tech-grid-bg` (radial grid dots), and `.dot-matrix` / dashed progress indicators.
- [x] **WIP-03**: Interactive audio and hover telemetry feedback: mechanical transitions, active row red glow, high-contrast hover states matching `sample_themes/wipeout_enterprise_dashboard.html`.

### Category 4: Wipeout Telemetry Layout Shell & Views (LAY)

- [x] **LAY-01**: Top Bar implemented:
  - Project name (`NEXUS//ENTERPRISE` position)
  - `://gsd_viz` protocol indicator with cleaned SVG brand logo from `brand/`
  - Active management view title (`GLOBAL FLEET TELEMETRY`)
  - Release badge (`GSD VISUALIZER • RELEASE v1.1`)
  - Real-time SSE latency indicator chip (`NODE LATENCY`)
  - Active theme badge (`CLUSTER`)
  - Notifications toggle drawer icon
- [x] **LAY-02**: Primary & Secondary Menu Bars implemented:
  - Primary menu: Fleet Overview, 2D Graph, 3D Universe, Macro DAG, Kanban, Gantt, Analytics
  - Secondary menu: Contextual filters, phase groupings, and display toggles
- [x] **LAY-03**: Left Sidebar implemented:
  - Enterprise Modules: Interactive phases list with status chips and active selection
  - Speed Class: Current milestone progress, completion percentage, and plan counts
  - Runtime Health: Live GSD execution status, wave progression, and anomaly counters
- [x] **LAY-04**: Middle Workspace Telemetry Cluster implemented:
  - Objective Speed: Selected Phase's plans list with dot-matrix progress indicators
  - Pass Bonus Rating: Selected Phase's atomic tasks and checklist items
  - Acceleration Pads: Phase progress with mechanical dashed progress meters
  - Directive Area: Live running phase summary feed and execution directive
- [x] **LAY-05**: Pop-out Right Sidebar implemented:
  - Vessel Telemetry HUD: Detailed Node/Plan Inspector, plan metadata, AST raw markdown preview, and sidecar team annotations
- [x] **LAY-06**: Bottom Telemetry Status Bar implemented:
  - System metrics strip: live file watcher event counter, connected SSE stream state, latency ping, and hotkey quick-legend (`[ESC] Recenter`, `[/] Search`, `[TAB] HUD`)

### Category 5: Brand Asset Polish (BRD)

- [x] **BRD-01**: Clean and optimize `brand/gsd-viz_master_icon.svg` (stripping unnecessary transform matrix bloat, normalizing viewBox, ensuring crisp rendering at 16px, 24px, 32px, and 64px).
- [x] **BRD-02**: Embed cleaned brand icon into the Top Bar header, favicon, and telemetry badges.

---

## Future Requirements

- Bi-directional `.planning` task manipulation directly from the Wipeout HUD.
- Integration of remaining themes from `sample_themes/` (Architectural Blueprint CAD, Cyberpunk Dark/Light, CRT Terminal).
- Sound FX engine (synthesizer clicks and telemetry audio cues) toggled by the audio button.

## Out of Scope

- Cloud multi-tenant authentication or remote database synchronization.
- Editing external source files or executing arbitrary bash commands outside GSD CLI.

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| HUB-01 | TBD | Complete |
| HUB-02 | TBD | Complete |
| HUB-03 | TBD | Complete |
| HUB-04 | TBD | Complete |
| HUB-05 | Phase 14 | Complete |
| THM-01 | Phase 10 | Complete |
| THM-02 | Phase 10 | Complete |
| THM-03 | Phase 10 | Complete |
| WIP-01 | Phase 11 | Complete |
| WIP-02 | Phase 11 | Complete |
| WIP-03 | Phase 11 | Complete |
| LAY-01 | TBD | Complete |
| LAY-02 | TBD | Complete |
| LAY-03 | TBD | Complete |
| LAY-04 | TBD | Complete |
| LAY-05 | TBD | Complete |
| LAY-06 | TBD | Complete |
| BRD-01 | Phase 10 | Complete |
| BRD-02 | Phase 10 | Complete |
