# gsd-viz

## What This Is

`gsd-viz` is a visual-based management and inspection dashboard for GSD (`gsd-core`) projects. It extracts, parses, and monitors `.planning/` directory artifacts and git histories, rendering project state through multiple dynamic views—interactive dependency graphs, Kanban boards, Gantt charts, project timelines, workload matrices, and 3D spatial phase graphs—with live markdown previewing, alerting, and team collaboration.

## Core Value

Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## Current Milestone: v1.1 Multi-Repo Hub & Wipeout Geometry Theme Engine

Transform `gsd-viz` into a multi-repository management station with live multi-project discovery, and introduce a structural geometric theme engine kicking off with the Wipeout Enterprise AG-Racing HUD design system.

### Goals

1. **Multi-Project & Multi-Repository Station:**
   - Open or specify a root directory path to scan and auto-discover `.planning/` directories across multiple repositories.
   - Live aggregated Fleet Overview showing real-time status, milestone progress, active phase, and health metrics for every discovered repository.
   - Smooth one-click switching between active project targets while maintaining live SSE file-watcher streams.

2. **Structural Geometric Theme Engine:**
   - Architectural upgrade from flat color CSS variable switching to full structural geometry tokens (clip-path chamfers, cut-corner polygons, HUD technical corner brackets, corner ticks, dot-matrix and dashed progress meters, technical grid overlays, mechanical bevels).
   - Theme framework capable of driving bespoke UI layouts and element styles across views.

3. **Wipeout Enterprise Dashboard Theme & Layout Adaptation:**
   - Implement the Wipeout AG-Racing / Enterprise Telemetry design language from `sample_themes/wipeout_enterprise_dashboard.html` (Rajdhani + Barlow Condensed + Share Tech Mono, `--wo-red`, `--wo-black`, `--wo-light-gray`, technical bracketed boxes, dotted meters).
   - Layout Architecture:
     - **Top Bar:** Project name (`NEXUS//ENTERPRISE` area), `://gsd_viz` protocol indicator, active management view title (`GLOBAL FLEET TELEMETRY`), `GSD VISUALIZER • RELEASE v1.1`, live stream SSE pulse chip (`NODE LATENCY`), theme chip (`CLUSTER`), notification drawer toggle.
     - **Menu Bar:** Primary navigation hub (Fleet Overview, Phase Management Views: 2D Graph, 3D Universe, Macro DAG, Kanban, Gantt, Analytics).
     - **Secondary Sub-Menu Bar:** Contextual view filters, phase grouping, and camera presets.
     - **Left Sidebar:** Enterprise Modules (Phases list), Speed Class (Milestone progress & details), Runtime Health (active execution status & anomaly counters).
     - **Middle Workspace:**
       - *Objective Speed slot:* Selected Phase's Plans list with Wipeout dotted progress meters.
       - *Pass Bonus Rating slot:* Selected Phase's atomic Tasks & checklist.
       - *Acceleration Pads slot:* Selected Phase overall progress with dashed mechanical progress bars.
       - *Directive Area:* Live running phase execution telemetry & summary feed.
     - **Pop-out Right Sidebar:** Vessel Telemetry HUD (Detailed Node/Plan Inspector, plan metadata, AST raw preview, sidecar annotations).
     - **Bottom Bar:** High-density telemetry status strip (live file watcher event counter, connected SSE stream state, latency ping, hotkey quick-legend).

4. **Brand Asset Integration:**
   - Clean up and optimize SVG icon assets in `brand/` (`gsd-viz_master_icon.svg`) for seamless embedding across the top bar, favicon, and telemetry badges.

## Requirements

### Validated (v1.0)

- [x] Fastify + TypeScript backend watching local `.planning/` directories via `chokidar` with real-time SSE updates.
- [x] Robust markdown & frontmatter AST parser engine extracting roadmap phases, plans, requirements, and state metrics into strongly typed JSON structures.
- [x] Multi-view presentation suite (Kanban, CPM Gantt, Workload matrix, Tree & List views, 2D React Flow DAG, 3D Three.js Spatial Universe).
- [x] Swappable visual themes (Cyberpunk, Blueprint, Obsidian Dark, Crisp Paper, Terminal HUD) adhering to Operate & Read standards.
- [x] Contextual graph analytics & anomaly detection (cycles, bottlenecks, drift) with consolidated alerts.
- [x] Sidecar SQLite database for non-destructive team collaboration (comments, annotations).
- [x] Containerized deployment with multi-stage `Dockerfile` and `docker-compose.yml`.

### Active (v1.1)

- [ ] Multi-Project Root Scanner API: Backend endpoint to scan a given root directory recursively or shallowly for `.planning/` structures and return project metadata.
- [ ] Active Project Switcher: Backend session / client selector to seamlessly switch the active monitored project and redirect SSE watcher streams without restarting the server.
- [ ] Multi-Project Fleet Overview Dashboard: High-level macro view showing all discovered projects, current milestone, overall progress, active phase, and health status cards.
- [ ] Geometric Theme Token Architecture: System supporting structural styling tokens (clip-path shapes, border corner decorators, grid textures, typography triplets) in addition to color palettes.
- [ ] Wipeout Enterprise Theme Component Library: Chamfered cut-boxes (`wo-cut-box`), technical corner brackets (`hud-brackets`), corner ticks (`tech-border-corners`), dot-matrix progress bars, and dashed acceleration meters.
- [ ] Wipeout Layout Shell: Implementation of the Top Bar, Primary Menu Bar, Secondary Menu Bar, Left Sidebar (Modules, Speed Class, Runtime Health), Middle Telemetry Cluster (Objective Speed, Pass Bonus, Acceleration Pads, Directive), Pop-out Right Vessel Telemetry HUD, and High-Density Bottom Status Bar.
- [ ] Brand SVG Polish & Top Bar Integration: Cleaned, optimized SVG icon from `brand/gsd-viz_master_icon.svg` integrated into the top bar header.

### Out of Scope

- Bi-directional destructive editing of `.planning` files (preserves read-only source-of-truth integrity).
- Cloud-hosted SaaS or remote multi-tenant authentication (local/self-hosted focus).
- Direct file modifications to external repositories outside of `.gsd-viz` sidecar state.

## Context

- Visualizes projects structured under `@opengsd/gsd-core` conventions.
- Works either as a containerized app mounted to any repository or as a standalone server running adjacent to `gsd-core`.
- High standard of UI craft (Operate mode: density, immediate scanability, keyboard accessibility, 150-250ms feedback transitions).

## Constraints

- **Tech Stack**: Frontend: React 19 + Vite + Tailwind CSS + shadcn/ui + React Flow / AntV G6 / Three.js. Backend: Fastify + TypeScript + SQLite.
- **Portability**: Must build and run effortlessly via `docker compose up` mounting a target `.planning` folder.
- **Data Integrity**: Under no circumstances should visualization or alerting corrupt `.planning` markdown or frontmatter files.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Web App with Fastify backend + Docker | Clean containerization, shared TypeScript types across parser and frontend, real-time file system events | Validated in v1.0 |
| React Flow + AntV G6 + Three.js | React Flow provides custom interactive cards/nodes; G6 handles large 2D DAG networks; Three.js delivers 3D spatial state visualization | Validated in v1.0 |
| Non-destructive Read-Only Phase 1 | Prevents accidental state corruption during initial deployment while perfecting AST parsing and analytics | Validated in v1.0 |
| Local SQLite for Collaboration | Stores comments, tags, and alert histories without polluting git tracked `.planning` documents | Validated in v1.0 |
| Pure TypeScript (No WASM) | Avoids build complexity and dual-language maintenance while delivering 60fps graph rendering | Validated in v1.0 |
| Structural Geometric Theme Engine | Themes need to alter geometry (clip paths, brackets, matrix bars) not just colors to recreate authentic sci-fi/industrial aesthetics | Active (v1.1) |
| Dynamic Workspace Root Switching | Enables managing an entire team or developer workspace with dozens of repositories from a single gsd-viz instance | Active (v1.1) |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state
