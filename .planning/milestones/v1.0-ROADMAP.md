# Roadmap: gsd-viz

## Overview

`gsd-viz` delivers a high-performance visual management dashboard and inspection cockpit for GSD projects. The roadmap is structured as 9 vertical MVP slices: starting from an end-to-end walking skeleton (AST parser, Fastify SSE server, and React 19 UI shell with a slide-over markdown viewer), progressing through interactive 2D graph visualizations and live file streaming, multi-lane temporal management views, high-density macro exploration, swappable aesthetic themes, contextual graph analytics with consolidated alerting, out-of-band SQLite sidecar collaboration, and a 3D spatial universe, culminating in a hardened multi-stage Docker distribution.

## Phases

- [x] **Phase 1: Core E2E Walking Skeleton** - Resilient AST parser, Fastify SSE streaming hub, and React 19 UI shell with slide-over markdown viewer
- [x] **Phase 2: Interactive 2D Graph Visualizer & State Streaming** - React Flow plan DAG, chokidar watcher, and differential State Ratchet
- [x] **Phase 3: Temporal Management Views** - Interactive Kanban board with @dnd-kit/react, PERT/CPM critical path Gantt, and workload matrix
- [x] **Phase 4: High-Density Macro Exploration & Search** - AntV G6 macro DAG, global Cmd+K command palette, and Tree/List views
- [x] **Phase 5: Swappable Theme Engine & UX Modes** - 5 Tailwind CSS v4 themes and dual Operate/Read operational modes
- [x] **Phase 6: Graph Analytics, Anomaly Detection & Consolidated Alerting** - Tarjan's SCC cycle detection, orphaned tasks, and bottleneck analysis
- [x] **Phase 7: Sidecar Team Collaboration** - Non-destructive node:sqlite WAL sidecar, 4-tier AST anchor cascade, and teammate mentions
- [x] **Phase 8: 3D Spatial Universe & WebGL Multi-Engine** - Three.js/R3F cosmic topology with Web Worker physics and WebGL context manager
- [x] **Phase 9: Containerization, Hardening & Security Sandbox** - Multi-stage Dockerfile, docker-compose :ro mount, and CSP security

## Phase Details

### Phase 1: Core E2E Walking Skeleton
**Goal**: Deliver a functional vertical slice that parses .planning files, serves them via Fastify with SSE streaming, and renders an initial Vite+React UI shell with an XSS-sanitized markdown preview drawer.
**Mode:** mvp
**Scope**: Fastify v5 server setup, path sandboxing, read-retry backoff, AST parsers for ROADMAP/PLAN/STATE/REQUIREMENTS, SSE stream hub with reconnect buffer, React 19 SPA shell, slide-over preview drawer with DOMPurify sanitization.
**Depends on**: Nothing (first phase)
**Requirements**: INGEST-01, INGEST-02, INGEST-03, INGEST-04, INGEST-05, INGEST-06, STREAM-01, STREAM-04, UI-01, UI-04
**Success Criteria** (what must be TRUE):
  1. Fastify v5 server starts on the configured port and enforces path sandboxing, blocking access attempts outside the designated workspace root.
  2. Parser extracts milestones, phases, wave dependencies, checklist tasks, dual-source state, and requirements into strongly typed JSON even under simulated Windows EBUSY/EPERM file lock contention.
  3. React 19 frontend connects to the server's SSE endpoint and automatically updates UI state with monotonic event replay upon simulated network reconnect.
  4. User can click any parsed phase or plan item in the initial UI to open a slide-over drawer rendering markdown with syntax-highlighted code and DOMPurify sanitization.
**Plans**: 4 plans
**UI hint**: yes

Plans:
- [x] 01-01-PLAN.md — Fastify server foundation, workspace path sandboxing, and monotonic SSE event streaming hub
- [x] 01-02-PLAN.md — Unified AST parser engine for ROADMAP, PLAN, STATE, and REQUIREMENTS with Windows lock retry backoff
- [x] 01-03-PLAN.md — Vite 6 + React 19 client shell with SSE event listener and unified state management
- [x] 01-04-PLAN.md — Slide-over markdown preview drawer with DOMPurify sanitization and syntax highlighting

### Phase 2: Interactive 2D Graph Visualizer & State Streaming
**Goal**: Provide an interactive 2D node-based DAG of project execution plans with live debounced filesystem synchronization and differential state updates.
**Mode:** mvp
**Scope**: chokidar v4 watcher with 75ms/250ms sliding-window queue, differential State Ratchet with SHA-256 section hashing, @xyflow/react v12 plan/task DAG cards, Dagre auto-layout with drag repositioning, and drawer integration on node selection.
**Depends on**: Phase 1
**Requirements**: STREAM-02, STREAM-03, GRAPH2D-01, GRAPH2D-02, GRAPH2D-04
**Success Criteria** (what must be TRUE):
  1. Modifying a .planning/ file on disk triggers a debounced update (within 75-250ms) without full UI re-render, applying differential SHA-256 deltas.
  2. User can view execution plans and wave dependencies as an interactive DAG rendered with @xyflow/react displaying plan status, progress badges, and dependency edges.
  3. User can trigger Dagre hierarchical auto-layout to arrange nodes cleanly and manually drag nodes to custom positions.
  4. Clicking any graph node opens the slide-over markdown preview drawer focused on the corresponding plan or phase document.
**Plans**: 3 plans
**UI hint**: yes

Plans:
- [x] 02-01-PLAN.md — Chokidar v4 debounced watcher queue and SHA-256 State Ratchet differential delta engine
- [ ] 02-02-PLAN.md — React Flow (@xyflow/react) interactive canvas with custom plan/task nodes and dependency edges
- [ ] 02-03-PLAN.md — Dagre auto-layout engine, node repositioning, and node-to-drawer inspection linkage

### Phase 3: Temporal Management Views
**Goal**: Deliver time-oriented and resource-oriented operational views including an interactive multi-lane Kanban board, a critical path PERT/CPM Gantt chart, and workload allocation matrix.
**Mode:** mvp
**Scope**: @dnd-kit/react Kanban board (Phase, Plan, Task grouping), PERT/CPM Gantt chart with slack calculation, chronological project timeline with milestone badges, agent/workstream workload matrix.
**Depends on**: Phase 2
**Requirements**: VIEW-01, VIEW-02, VIEW-03, VIEW-04
**Success Criteria** (what must be TRUE):
  1. User can triage project tasks and plans across Kanban swimlanes (grouped by Phase Status, Plan Progress, or Task Lifecycle) with smooth drag-and-drop feedback using @dnd-kit/react.
  2. User can view a critical path Gantt chart calculating PERT/CPM schedules from plan wave dependencies, with critical path edges highlighted.
  3. User can inspect the Project Timeline showing completed milestones, active phase progress, and planned iterations.
  4. User can monitor agent and workstream allocations in a workload matrix mapping tasks to subagents and execution workstreams.
**Plans**: 3 plans
**UI hint**: yes

Plans:
- [ ] 03-01-PLAN.md — Interactive multi-lane Kanban board using @dnd-kit/react with status/wave/task groupings and simulation
- [ ] 03-02-PLAN.md — PERT/CPM critical path calculation engine, zero-slack Gantt chart, and project timeline
- [x] 03-03-PLAN.md — Workload & subagent allocation matrix, heatmap density, and global view mode switcher tabs

### Phase 4: High-Density Macro Exploration & Search
**Goal**: Enable rapid keyboard-driven navigation and macroscopic project visualization for large-scale repositories via AntV G6, global command palette, and structured tree/list views.
**Mode:** mvp
**Scope**: AntV G6 v5 Canvas/WebGL engine for large DAGs (>250 nodes), global Cmd+K command palette with fuzzy search, searchable hierarchical Tree and virtualized List views with faceted filtering.
**Depends on**: Phase 3
**Requirements**: GRAPH2D-03, UI-03, VIEW-05
**Success Criteria** (what must be TRUE):
  1. User can toggle to a high-density macro DAG view powered by AntV G6 v5 that pans and zooms at 60fps even with >250 nodes.
  2. User can trigger the global command palette (Cmd+K / Ctrl+K) from any screen and jump directly to any phase, plan, task, or requirement in under 50ms.
  3. User can browse and filter the entire project hierarchy using expandable Tree and searchable List views with faceted status filters and keyboard navigation.
**Plans**: 3 plans
**UI hint**: yes

Plans:
- [ ] 04-01-PLAN.md — Global Cmd+K / Ctrl+K command palette with instant fuzzy search and deep-linking navigation
- [ ] 04-02-PLAN.md — Hierarchical Tree and filterable List views with faceted filtering and keyboard navigation
- [ ] 04-03-PLAN.md — AntV G6 v5 high-density Canvas/WebGL macro DAG engine with zoom/pan and minimap

### Phase 5: Swappable Theme Engine & UX Modes
**Goal**: Establish distinctive visual identities and ergonomic ergonomics through 5 swappable aesthetic themes and dual Operate/Read UX modes.
**Mode:** mvp
**Scope**: CSS variable theme tokens (Cyberpunk, Blueprint, Obsidian Dark, Crisp Paper, Terminal HUD), instantaneous theme switcher, dual Operate (high-density triage, keyboard chords) vs. Read (spacious typography, editorial rhythm) modes.
**Depends on**: Phase 4
**Requirements**: UI-02, UI-05
**Success Criteria** (what must be TRUE):
  1. User can switch instantly between 5 distinct themes (Cyberpunk, Blueprint, Obsidian Dark, Crisp Paper, Terminal HUD) without layout flickering or page reloads.
  2. User can toggle between Operate mode (dense spacing, compact rows, keyboard-chord shortcuts) and Read mode (spacious typography, optimized line lengths).
  3. Selected theme and UX mode persist across browser reloads via client-side storage.
**Plans**: 2 plans
**UI hint**: yes

Plans:
- [ ] 05-01-PLAN.md — Swappable Theme Engine with 5 CSS variable palettes, localStorage persistence, and Header selector dropdown
- [ ] 05-02-PLAN.md — Dual UX Operational Modes (Operate vs Read), Header mode toggle pill, and layout density adaptations

### Phase 6: Graph Analytics, Anomaly Detection & Consolidated Alerting
**Goal**: Provide automated topological and structural auditing to detect circular blockers, orphaned tasks, milestone drift, and bottleneck plans with debounced alert consolidation.
**Mode:** mvp
**Scope**: Tarjan's SCC cycle detection on typed BLOCKS edges, orphan/sinkless task detection, Brandes' betweenness centrality for bottleneck analysis, 3.5s hysteresis alert consolidation engine.
**Depends on**: Phase 5
**Requirements**: ALERT-01, ALERT-02, ALERT-03, ALERT-04
**Success Criteria** (what must be TRUE):
  1. Circular blocking dependencies across plans are detected via Tarjan's SCC algorithm and flagged with an alert without triggering false positives on informational cross-references.
  2. Orphaned tasks (unmapped requirements or unreferenced plans) are identified and surfaced in an anomaly inspector.
  3. Structural bottlenecks and milestone drift are calculated using Brandes' betweenness centrality, highlighting plans at risk of stalling execution.
  4. Multiple concurrent alerts are consolidated and deduplicated across a 3.5s hysteresis stabilization window to prevent notification storms during agent generation runs.
**Plans**: 3 plans
**UI hint**: yes

Plans:
- [x] 06-01-PLAN.md — In-memory graph analytics engine with Tarjan's SCC cycle detection for typed BLOCKS edges and orphan task/requirement discovery
- [x] 06-02-PLAN.md — Brandes' betweenness centrality calculation, milestone drift detection, and GET /api/analytics/alerts endpoint
- [ ] 06-03-PLAN.md — Consolidated alerting engine with 3.5s hysteresis window, fingerprint deduplication, Header Alerts Center, and node warning overlays

### Phase 7: Sidecar Team Collaboration
**Goal**: Provide non-destructive team collaboration, annotations, and threaded comments persisted in a sidecar SQLite database with resilient 4-tier AST anchors.
**Mode:** mvp
**Scope**: node:sqlite WAL database (.planning/.gsd-viz/collab.db), 4-tier AST anchor cascade (content hash -> AST path -> fuzzy window -> line offset -> orphan quarantine), zero-mutation guarantee on .planning/ files, teammate mentions.
**Depends on**: Phase 6
**Requirements**: COLLAB-01, COLLAB-02, COLLAB-03
**Success Criteria** (what must be TRUE):
  1. User can post threaded comments, annotations, and teammate mentions on any phase, plan, or task, persisted immediately to the sidecar SQLite database in WAL mode.
  2. Comments remain anchored to their intended markdown targets across subsequent edits using the 4-tier AST anchor cascade (falling back to the orphan drawer only if a section is deleted).
  3. The underlying .planning/ markdown files remain 100% unaltered and unmutated throughout all collaboration interactions.
**Plans**: 3 plans
**UI hint**: yes

Plans:
- [x] 07-01-PLAN.md — Embedded node:sqlite sidecar database and schema with WAL mode, automated migrations, and zero .planning/ mutation guarantee
- [x] 07-02-PLAN.md — 4-tier AST anchor cascade engine (Node ID -> Heading -> Fingerprint -> Line) and collaboration REST/SSE routes
- [ ] 07-03-PLAN.md — UI collaboration layer with drawer comment threads, inline annotation triggers, teammate mentions, and card badges

### Phase 8: 3D Spatial Universe & WebGL Multi-Engine
**Goal**: Render a 3D interactive force-directed spatial universe of project milestones, phases, and tasks using Three.js and React Three Fiber v9 with Web Worker physics and clean GPU memory management.
**Mode:** mvp
**Scope**: Three.js / @react-three/fiber v9 / 3d-force-graph, offscreen Web Worker for d3-force-3d physics simulation, THREE.InstancedMesh with distance-based LOD, smooth camera Fly-To interpolation, strict WebGL canvas disposal.
**Depends on**: Phase 7
**Requirements**: GRAPH3D-01, GRAPH3D-02, GRAPH3D-03
**Success Criteria** (what must be TRUE):
  1. User can explore the project topology in a 3D cosmic view where milestones act as gravitational centers, phases orbit as spheres, and tasks form constellations.
  2. Force simulation physics execute inside a dedicated Web Worker, maintaining a smooth 60fps render loop on the main thread during navigation.
  3. Switching between 2D and 3D views cleans up geometries, materials, and textures via a singleton WebGL canvas lifecycle, preventing CONTEXT_LOST_WEBGL errors and GPU memory leaks.
**Plans**: 3 plans
**UI hint**: yes

Plans:
- [x] 08-01-PLAN.md — Three.js and R3F v9 scene foundation with singleton WebGL context lifecycle manager, recursive disposal, and InstancedMesh LOD
- [x] 08-02-PLAN.md — Dedicated Web Worker 3D force physics simulation with zero-copy Float32Array streaming, Coulomb repulsion, and Hooke springs
- [x] 08-03-PLAN.md — Cosmic 3D view interaction in packages/web: OrbitControls, fly-to camera focus animations, glowing splines, and drawer linkage

### Phase 9: Containerization, Hardening & Security Sandbox
**Goal**: Package the complete application into a hardened, production-ready multi-stage Docker container with read-only .planning/ host mounts, security policies, and robust volume persistence.
**Mode:** mvp
**Scope**: Multi-stage Dockerfile (node:22-bookworm-slim), docker-compose.yml with :ro mount for .planning/ and persistent volume for SQLite, container watcher adaptation, Content Security Policy headers, secret regex scrubber.
**Depends on**: Phase 8
**Requirements**: DEPLOY-01, DEPLOY-02, DEPLOY-03
**Success Criteria** (what must be TRUE):
  1. Application builds into a lean multi-stage Docker image based on node:22-bookworm-slim without C++ native compilation toolchains.
  2. Running docker compose up mounts the host's .planning/ directory as strictly read-only (:ro) and successfully parses and renders project state.
  3. Sidecar collaboration data persists in a named Docker volume (gsd_viz_data) across container restarts and updates.
  4. Server enforces Content Security Policy (CSP) headers, complete path sandboxing, and regex scrubbing to prevent credential leakage.
**Plans**: 3 plans

Plans:
- [x] 09-01-PLAN.md — Production unified serving with @fastify/static, SPA fallback routing, secret scrubbing, and CSP headers
- [x] 09-02-PLAN.md — Hardened Multi-Stage Dockerfile (deps -> builder -> runner) using node:22-bookworm-slim and non-root USER node
- [x] 09-03-PLAN.md — Production docker-compose.yml with read-only host workspace mounting (:ro), persistent sidecar volume, and container watcher adaptation

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Core E2E Walking Skeleton | 4/4 | Complete | 2026-11-10 |
| 2. Interactive 2D Graph Visualizer & State Streaming | 3/3 | Complete | 2026-11-10 |
| 3. Temporal Management Views | 3/3 | Complete | 2026-11-10 |
| 4. High-Density Macro Exploration & Search | 3/3 | Complete | 2026-11-10 |
| 5. Swappable Theme Engine & UX Modes | 2/2 | Complete | 2026-11-10 |
| 6. Graph Analytics, Anomaly Detection & Consolidated Alerting | 3/3 | Complete | 2026-11-10 |
| 7. Sidecar Team Collaboration | 3/3 | Complete | 2026-11-10 |
| 8. 3D Spatial Universe & WebGL Multi-Engine | 3/3 | Complete | 2026-11-10 |
| 9. Containerization, Hardening & Security Sandbox | 3/3 | Complete | 2026-11-10 |