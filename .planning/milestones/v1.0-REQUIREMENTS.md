# Requirements: gsd-viz

**Defined:** 2026-11-10
**Core Value:** Empower developers and teams to effortlessly understand, track, and navigate complex vibe-coded software engineering projects through instant, interactive 2D/3D visualizations and contextual analytics without ever altering the underlying `.planning` source truth.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Ingestion & AST Parser Engine

- [x] **INGEST-01**: Parser extracts metadata, milestones, phases, and status from `ROADMAP.md` into strongly typed JSON.
- [x] **INGEST-02**: Parser extracts wave dependencies, plan steps, and task checklists from `PLAN.md` files.
- [x] **INGEST-03**: Parser extracts project memory and active flags from `STATE.md` with dual-source synchronization.
- [x] **INGEST-04**: Parser extracts atomic requirements from `REQUIREMENTS.md` with status mappings.
- [x] **INGEST-05**: Robust read-retry backoff handles Windows file lock contention (`EBUSY`/`EPERM`) and partial writes during active agent runs.
- [x] **INGEST-06**: Strict filesystem sandboxing ensures the parser only accesses canonical files within the targeted workspace root.

### Real-Time Streaming & Server Hub

- [x] **STREAM-01**: Fastify v5 server runs on a configurable port with CORS and security headers.
- [x] **STREAM-02**: `chokidar` v4 watcher monitors `.planning/` with a sliding-window debounce queue (75ms window / 250ms cap).
- [x] **STREAM-03**: State Ratchet calculates differential deltas using SHA-256 section hashes, avoiding full re-renders for unchanged files.
- [x] **STREAM-04**: SSE / WebSocket event bus broadcasts state changes with a reconnection replay buffer.

### UI Shell, Navigation & Themes

- [x] **UI-01**: Vite 6 + React 19 single-page application shell with sub-second HMR.
- [ ] **UI-02**: Five swappable Tailwind CSS v4 themes: Cyberpunk, Blueprint, Obsidian Dark, Crisp Paper, and Terminal HUD.
- [ ] **UI-03**: Global `Cmd+K` / `Ctrl+K` command palette for instant navigation across phases, plans, tasks, and requirements.
- [x] **UI-04**: Slide-over formatted markdown preview drawer with `DOMPurify` XSS sanitization and syntax highlighting.
- [ ] **UI-05**: Dual UX modes (Operate mode for dense tactical work vs. Read mode for prose documentation).

### 2D Interactive Graph Visualizations

- [ ] **GRAPH2D-01**: Interactive node-based graph using `@xyflow/react` v12 rendering plan/task cards with status badges and dependency edges.
- [ ] **GRAPH2D-02**: Automatic hierarchical DAG layout (Dagre engine) with manual drag repositioning.
- [ ] **GRAPH2D-03**: High-density macro DAG view using AntV G6 v5 for large projects (>250 nodes) with smooth 60fps pan/zoom.
- [ ] **GRAPH2D-04**: Node selection links directly into the slide-over markdown preview drawer.

### Temporal Views & Workload Management

- [ ] **VIEW-01**: Kanban board with swimlanes grouped by Phase Status, Plan Progress, or Task Lifecycle using `@dnd-kit/react`.
- [ ] **VIEW-02**: Critical path Gantt chart calculating PERT/CPM schedules from plan wave dependencies.
- [ ] **VIEW-03**: Project Timeline view showing completed milestones, current phase, and planned iterations.
- [x] **VIEW-04**: Workload & Agent allocation matrix mapping tasks to subagents and execution workstreams.
- [ ] **VIEW-05**: Hierarchical Tree view and searchable List view with faceted filters.

### Contextual Graph Analytics & Multi-Model Alerting

- [x] **ALERT-01**: Tarjan's SCC cycle detection identifies circular blocking dependencies across typed `BLOCKS` edges.
- [x] **ALERT-02**: Graph analytics surfaces orphaned tasks (unmapped requirements or unreferenced plans).
- [x] **ALERT-03**: Milestone drift detector flags phase blockers and progress bottlenecks using Brandes' betweenness centrality.
- [ ] **ALERT-04**: Alert consolidation and deduplication engine applies a 3.5s hysteresis stabilization window to prevent notification storms.

### Sidecar Team Collaboration

- [x] **COLLAB-01**: Sidecar SQLite database (`node:sqlite`) persists comments, annotations, and teammate mentions with WAL mode.
- [x] **COLLAB-02**: 4-tier AST anchor cascade pins comments to section headings, task fingerprints, or lines resilient to markdown edits.
- [x] **COLLAB-03**: Zero-mutation guarantee: Collaboration data is stored exclusively in SQLite without modifying `.planning/` files.

### 3D Spatial Universe

- [ ] **GRAPH3D-01**: 3D interactive force-directed graph rendering project topology using Three.js and `@react-three/fiber` v9.
- [ ] **GRAPH3D-02**: Web Worker physics isolation ensures 60fps simulation without blocking the UI main thread.
- [ ] **GRAPH3D-03**: InstancedMesh Level-of-Detail (LOD) and singleton WebGL canvas lifecycle prevent GPU memory leaks and context loss.

### Containerization & Deployment

- [x] **DEPLOY-01**: Multi-stage `Dockerfile` (`deps` -> `builder` -> `runner`) based on `node:22-bookworm-slim`.
- [x] **DEPLOY-02**: `docker-compose.yml` mounts the host project's `.planning/` directory as read-only (`:ro`).
- [x] **DEPLOY-03**: Persistent named volume preserves the sidecar SQLite database across container restarts.

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Bi-directional Editing

- **EDIT-01**: Inline editing of markdown checklists and task status directly from the visualizer UI.
- **EDIT-02**: Git commit authoring from the UI when updating phase states.

### Enterprise & Remote Sync

- **REMOTE-01**: GitHub PR / Issue two-way webhook synchronization.
- **REMOTE-02**: Multi-user real-time cursor presence and collaborative canvas editing.

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| In-browser WASM compilation | Pure TypeScript and WebGL provide 60fps performance without dual-language toolchain overhead. |
| Destructive writes in Phase 1 | Preserves non-destructive read-only safety for `.planning/` source documents. |
| Multi-tenant cloud SaaS auth | System is designed for developer-local workstations and self-hosted team Docker environments. |
| Jira-style arbitrary custom fields | Project strictly conforms to standardized `@opengsd/gsd-core` conventions. |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INGEST-01 | Phase 1 | Complete |
| INGEST-02 | Phase 1 | Complete |
| INGEST-03 | Phase 1 | Complete |
| INGEST-04 | Phase 1 | Complete |
| INGEST-05 | Phase 1 | Complete |
| INGEST-06 | Phase 1 | Complete |
| STREAM-01 | Phase 1 | Complete |
| STREAM-02 | Phase 2 | Complete |
| STREAM-03 | Phase 2 | Complete |
| STREAM-04 | Phase 1 | Complete |
| UI-01 | Phase 1 | Complete |
| UI-02 | Phase 5 | Pending |
| UI-03 | Phase 4 | Pending |
| UI-04 | Phase 1 | Complete |
| UI-05 | Phase 5 | Pending |
| GRAPH2D-01 | Phase 2 | Pending |
| GRAPH2D-02 | Phase 2 | Pending |
| GRAPH2D-03 | Phase 4 | Pending |
| GRAPH2D-04 | Phase 2 | Pending |
| VIEW-01 | Phase 3 | Pending |
| VIEW-02 | Phase 3 | Pending |
| VIEW-03 | Phase 3 | Pending |
| VIEW-04 | Phase 3 | Complete |
| VIEW-05 | Phase 4 | Pending |
| ALERT-01 | Phase 6 | Complete |
| ALERT-02 | Phase 6 | Complete |
| ALERT-03 | Phase 6 | Complete |
| ALERT-04 | Phase 6 | Pending |
| COLLAB-01 | Phase 7 | Complete |
| COLLAB-02 | Phase 7 | Complete |
| COLLAB-03 | Phase 7 | Complete |
| GRAPH3D-01 | Phase 8 | Pending |
| GRAPH3D-02 | Phase 8 | Pending |
| GRAPH3D-03 | Phase 8 | Pending |
| DEPLOY-01 | Phase 9 | Complete |
| DEPLOY-02 | Phase 9 | Complete |
| DEPLOY-03 | Phase 9 | Complete |

**Coverage:**
- v1 requirements: 37 total
- Mapped to phases: 37
- Unmapped: 0

---
*Requirements defined: 2026-11-10*
*Last updated: 2026-11-10 after roadmap creation (vertical MVP slices)*
