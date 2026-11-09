# Project Research Summary

**Project:** `gsd-viz` (Real-Time Visual Management Dashboard for GSD Projects)  
**Domain:** Real-Time Visual Project Management, AST Markdown Analysis & 2D/3D Interactive Visualization  
**Researched:** 2026-11-10  
**Confidence:** HIGH  

---

## Executive Summary

`gsd-viz` is a high-performance visual management dashboard and inspection cockpit specifically designed for autonomous, spec-driven development workflows orchestrated by `@opengsd/gsd-core`. Unlike conventional issue trackers (Jira, Linear) that remain decoupled from developer codebases and demand manual data entry, `gsd-viz` dynamically monitors, parses, and visually projects the living `.planning/` directory directly from workstation filesystems or containerized environments. It renders project roadmaps, active milestone states, multi-wave execution plans, task checklists, and cross-phase dependencies across multiple cognitive scales—from dense keyboard-first Kanban and Gantt triage views to interactive 2D Directed Acyclic Graph (DAG) flows and macroscopic 3D spatial phase universes—without ever modifying the underlying markdown source of truth.

The recommended engineering approach is a **Decoupled Hexagonal Reactive Observer** architecture. A lightweight Fastify 5 + TypeScript backend watches `.planning/` files using `chokidar` v4, buffers rapid bursts of file modifications from AI agents with a 75ms sliding-window debouncer, parses markdown syntax into strongly typed Abstract Syntax Trees (MDAST via `unified` / `remark-parse`), and computes differential state patches (prose, status, or topology mutations). State changes are streamed to connected clients via Server-Sent Events (SSE) or WebSockets. The frontend is built on React 19, Vite 6, Tailwind CSS v4, Zustand v5, and TanStack Query v5, coordinating a multi-engine canvas tier: React Flow (`@xyflow/react`) for interactive plan cards, AntV G6 for dense macro DAGs, and Three.js / React Three Fiber (`@react-three/fiber` v9 & `3d-force-graph`) for 3D phase topologies. User annotations, threaded comments, and alert logs are persisted strictly out-of-band in a local SQLite database (`node:sqlite` / Drizzle ORM) utilizing a resilient multi-tier AST anchor cascade.

The primary system risks stem from runtime collisions with active agent workflows, filesystem virtualization limits, and WebGL resource constraints. During execution storms, concurrent agent writes trigger partial file reads, truncated YAML frontmatter, and Windows `EBUSY` file locks. Running inside Docker desktop containers risks silent inotify event dropouts over VirtioFS/9P bind mounts. In 3D spatial views, repeated view toggling risks GPU VRAM leaks and browser WebGL context crashes. Furthermore, cross-hierarchy markdown references can trigger spurious circular dependency alerts, while unvalidated preview links introduce path traversal and XSS vulnerabilities. These risks are mitigated through retry backoff loops with stale-while-revalidate caching, adaptive polling within containers, strict WebGL scene traversal disposal, typed edge cycle detection (evaluating `BLOCKS` edges exclusively), and canonical `realpathSync` sandboxing with DOMPurify sanitization.

---

## Key Findings

### Recommended Stack

Detailed in [.planning/research/STACK.md](file:///c:/Users/C-Fu/Documents/gsd-viz/.planning/research/STACK.md).

The technology stack is unified around modern TypeScript, prioritizing native Node.js capabilities, React 19 concurrent features, and zero-native-compilation multi-stage Docker builds.

**Core technologies:**
- **Node.js (`>=22.12.0` / `24.x`):** Backend runtime matching `gsd-core` baseline; provides native `node:sqlite`, high-efficiency WebStreams, and eliminates `node-gyp` C++ toolchains in Docker.
- **Fastify (`^5.2.0`):** High-throughput HTTP, WebSocket (`@fastify/websocket`), and SSE backend; up to 2x faster than Express with native TypeScript and async plugin lifecycle.
- **React (`^19.0.0`):** Concurrent rendering, optimized transitions, and modern React 19 hooks supported across modern canvas libraries.
- **Vite (`^6.2.0`) & Tailwind CSS v4 (`@tailwindcss/vite`):** Sub-50ms HMR, CSS-first architecture with native CSS variables for instantaneous 5-theme switching without configuration overhead.
- **`@xyflow/react` (`^12.4.0`):** 2D node-based flow canvas for interactive phase and plan cards with custom DOM handles, minimap, and auto-layout via `@dagrejs/dagre`.
- **AntV G6 (`^5.0.0`):** High-density Canvas/WebGL graph visualization engine for macro repository dependency networks (500+ nodes) where DOM-based rendering throttles.
- **Three.js (`^0.174.0`), `@react-three/fiber` (`^9.0.0`), & `3d-force-graph` (`^1.77.0`):** 3D WebGL spatial universe rendering with instanced meshes and worker-offloaded force physics.
- **`@dnd-kit/react` (`^0.1.0`):** Native React 19 drag-and-drop toolkit for interactive Kanban columns (replaces legacy `@dnd-kit/core`).
- **`chokidar` (`^4.0.3`):** Cross-platform filesystem watcher; v4 drops native `fsevents` and glob patterns, watching directories with explicit ignore predicates and write-finish debouncing.
- **`unified` + `remark-parse` + `remark-gfm` + `gray-matter`:** Deterministic markdown AST parser and YAML metadata extractor converting planning markdown into strongly typed models validated by `zod`.
- **`node:sqlite` + `drizzle-orm` (`^0.39.0`):** Zero-friction embedded sidecar database for non-destructive user comments, annotations, and UI layouts.

---

### Expected Features

Detailed in [.planning/research/FEATURES.md](file:///c:/Users/C-Fu/Documents/gsd-viz/.planning/research/FEATURES.md).

The feature landscape balances immediate operational triage with strategic structural auditing and macroscopic visualization.

**Must have (table stakes):**
- **Real-Time Filesystem Ingestion (`chokidar` + SSE/WebSocket):** Sub-150ms state updates pushed directly to the UI when files are touched on disk.
- **Strict AST Markdown & Frontmatter Parser:** Fault-tolerant extraction of `STATE.md`, `ROADMAP.md`, `PLAN.md`, `REQUIREMENTS.md`, and `PROJECT.md` into validated schemas.
- **Interactive Kanban Board:** Multi-lane lifecycle triage (`Backlog`, `Planned`, `In-Progress`, `Verification/UAT`, `Completed`) with phase and agent filters.
- **Interactive 2D DAG Dependency Graph:** Phase wave and plan dependency visualizer using React Flow for rich DOM cards and AntV G6 for large-scale networks.
- **Slide-Over Markdown Preview Drawer:** Contextual slide-out panel (`shadcn/ui` Sheet) rendering formatted markdown specs and verification checklists with syntax highlighting.
- **Global Command Palette (`Cmd+K` / `Ctrl+K`):** Keyboard-driven fuzzy search to jump to any phase, plan, requirement, or documentation anchor in sub-50ms.
- **Searchable Hierarchical Tree & List Views:** Dense, expandable tree navigation (`Milestone -> Phase -> Plan -> Task`) with Vim-style keyboard shortcuts (`J`/`K`/`H`/`L`).
- **Non-Destructive Read-Only Guarantee:** Strict enforcement that inspecting or interacting with the UI never overwrites, mutates, or corrupts `.planning/` markdown files.

**Should have (competitive differentiators):**
- **3D Interactive Force Graph & Spatial Universe:** Three.js / R3F cosmic view modeling milestones as gravitational hubs, phases as orbital planets, and tasks as satellite constellations.
- **Dual UX Operational Modes (Operate vs. Read):** Toggle between dense, keyboard-chorded developer triage (`G+K`, `G+G`, `G+T`, compact rows) and calm, editorial documentation review.
- **5 Distinct Aesthetic Theme Palettes:** Cyberpunk, Blueprint, Obsidian Dark, Crisp Paper, and Terminal HUD driven by native Tailwind CSS variables.
- **Contextual DAG Analytics & Multi-Model Alerts:** Automated in-memory analysis computing Kahn's topological sort for cycles, orphan detection, and Brandes' betweenness centrality bottlenecks.
- **Non-Invasive SQLite Sidecar Collaboration:** Threaded comments and teammate annotations anchored to markdown AST positions with a 4-tier fallback cascade preventing drift across edits.
- **Interactive Gantt Chart with Critical Path Analysis:** Forward/backward pass PERT/CPM scheduling computing slack time and highlighting critical path dependencies in glowing amber/red.
- **Agent & Workstream Workload Matrix:** Concurrency heatmap tracking parallel agent worktrees, model token quotas (`workflow.smart_zone_tokens`), and execution durations.
- **Git Milestone Time-Travel Replay:** Scrubbable timeline slider replaying historical project evolution commit-by-commit.

**Defer (v2+ / Anti-Features):**
- **Direct In-Place Destructive Markdown Editing:** Deferred to v2+ to prevent accidental frontmatter corruption, merge conflicts, or state machine desynchronization during active runs.
- **In-Browser WebAssembly (WASM) Graph Engine:** Avoided; standard optimized JS/WebGL (AntV G6, Three.js InstancedMesh) handles 10,000+ nodes at 60fps without WASM complexity.
- **Cloud-Hosted Multi-Tenant SaaS & Auth:** Avoided; local workstation and self-hosted Docker container ethos.
- **Jira-Style Heavyweight Issue Tracking Bloat:** Custom fields, time-sheeting, and approval hierarchies are excluded in favor of strict GSD spec conformance.

---

### Architecture Approach

Detailed in [.planning/research/ARCHITECTURE.md](file:///c:/Users/C-Fu/Documents/gsd-viz/.planning/research/ARCHITECTURE.md).

`gsd-viz` operates as a Decoupled Hexagonal Reactive Observer. The authoritative on-disk GSD source truth (`.planning/`) is strictly isolated from ephemeral presentation projections, real-time push channels, and out-of-band collaboration data.

```
[Disk: .planning/*.md] (Read-Only)
       │
       ▼ (chokidar v4)
[Atomic Write Filter & 75ms Debounce Buffer]
       │
       ▼
[AST Parser (unified / remark / yaml)] ──(Safe Fallback)
       │
       ▼
[Differential State Engine] ──(State Ratchet: Prose / Status / Topology)
       │
       ├──────────────────────────────────────────┐
       ▼                                          ▼
[Canonical Graph In-Memory Update]         [Alert Engine Evaluation]
       │                                          │
       └──────────────────┬───────────────────────┘
                          ▼
                [Fastify SSE Hub] ──(text/event-stream)
                          │
                          ▼
            [React 19 SPA Client Store]
       (TanStack Query Cache + Zustand 60fps Slices)
                          │
       ┌──────────────────┼──────────────────┐
       ▼                  ▼                  ▼
[2D React Flow]     [AntV G6 DAG]      [3D R3F Universe]
```

**Major components:**
1. **Debounced Watcher & Ingestion Service (`chokidar` v4):** Watches `.planning/` recursively, ignores noise (`.git`, temp locks), coalesces write bursts into a 75ms sliding window (250ms max cap), and normalizes POSIX path delimiters.
2. **AST Parser & Differential State Engine (`unified` / `remark`):** Converts markdown text and YAML frontmatter into typed domain entities. Computes granular deltas using SHA-256 hashes (Tier 1 Prose, Tier 2 Status, Tier 3 Topology) to avoid global UI re-renders.
3. **Canonical Project Graph (In-Memory DAG):** Centralized graph service managing relationships between Milestones, Phases, Plans, Tasks, and Requirements. Validates execution wave constraints and supplies initial snapshots via REST.
4. **Real-Time Streaming Hub (Fastify SSE / WebSocket):** Pushes serialized state delta patches with monotonic event IDs and an in-memory ring buffer (last 100 events) enabling seamless client reconnection without full refresh.
5. **Dual-Tier Client State Store:** TanStack Query v5 manages server snapshot caching, refetching, and SSE patch application; Zustand v5 manages 60fps viewport coordinates, selection sets, theme preferences, and drawer states.
6. **Multi-Engine Visualization Tier:** Specializes rendering across `@xyflow/react` (interactive phase cards), AntV G6 (Canvas/WebGL macro graphs), and Three.js / R3F (3D spatial force graph with Web Worker physics and clean GPU context disposal).
7. **Sidecar Collaboration Layer (`node:sqlite` + Drizzle ORM):** Persistent local store in WAL mode handling comments, annotations, visual pinned coordinates, and alert dismissals without git pollution.

---

### Critical Pitfalls

Detailed in [.planning/research/PITFALLS.md](file:///c:/Users/C-Fu/Documents/gsd-viz/.planning/research/PITFALLS.md).

1. **Non-Atomic Writes & Parser Lock Contention During Agent Storms:**
   * *Problem:* Rapid writes from agents running `/gsd-execute-phase` yield empty buffers, truncated YAML, or Windows `EBUSY`/`EPERM` lock failures.
   * *Mitigation:* Implement read retry loops with exponential backoff (15ms, 45ms, 120ms); validate frontmatter delimiter integrity (`---`) before updating cache; apply stale-while-revalidate fallback caching.
2. **Docker Volume Host-to-Container Inotify Dropouts & WSL2 Polling Thrash:**
   * *Problem:* Inotify events fail to traverse Docker bind mounts on Windows (WSL2) and macOS (VirtioFS), while naive polling across large codebases consumes 100% CPU.
   * *Mitigation:* Scope watch targets exclusively to `/app/.planning`; enable an adaptive hybrid watcher (`IS_DOCKER=true` switches to scoped polling with `interval: 350ms`); expose `POST /api/events/refresh` for immediate host CLI triggers.
3. **WebGL Context Exhaustion and Uncollected GPU VRAM Leaks:**
   * *Problem:* Switching between 2D and 3D views allocates new WebGL contexts, crashing browsers with `CONTEXT_LOST_WEBGL` when exceeding the 8–16 context browser limit.
   * *Mitigation:* Maintain a single persistent `<Canvas>` instance; implement recursive `.dispose()` traversal on geometries, materials, and textures upon unmount; handle `webglcontextlost` and `webglcontextrestored` events.
4. **DOM Saturation & Force Simulation Convergence Stalls at Scale:**
   * *Problem:* Rendering >300 React Flow DOM nodes drops framerates below 10 FPS; unconstrained 3D force simulations vibrate indefinitely and freeze the UI thread.
   * *Mitigation:* Implement dynamic engine switching (React Flow for phase-level drill-downs, AntV G6 Canvas/WebGL for macro DAGs >250 nodes); offload force simulation physics to a dedicated Web Worker; tune Barnes-Hut approximation (`theta: 0.8`).
5. **Spurious Circular Dependency Detection via Cross-Hierarchy Graph Traversal:**
   * *Problem:* Informational cross-references between plans and roadmap documentation trigger false-positive critical cycle alarms.
   * *Mitigation:* Enforce strictly typed edge classifications (`BLOCKS`, `CONTAINS`, `REFERENCES`); execute Tarjan's SCC cycle detection exclusively across `BLOCKS` edges within the same hierarchical level.
6. **Unsanitized Markdown Preview Execution & Host Path Traversal:**
   * *Problem:* Previewing maliciously crafted planning markdown files allows path traversal (`../../etc/passwd`) or arbitrary script execution (XSS) in developer browsers.
   * *Mitigation:* Assert canonical root boundaries via `fs.realpathSync`; sanitize all rendered HTML using `DOMPurify` with an allowlist; enforce strict Content Security Policy (CSP) headers.

---

## Implications for Roadmap

Based on the combined technology stack, feature dependencies, architectural data flow, and pitfall mitigations, the recommended development roadmap is structured into 9 logical phases.

```
Phase 1: Ingestion & Sandboxed Parser Core
   │
   ▼
Phase 2: Debounced Watcher & Real-Time Streaming Bus
   │
   ▼
Phase 3: Dual-Mode UI Shell & Navigation Suite
   │
   ├───────────────────────────┐
   ▼                           ▼
Phase 4: 2D Graph Engine    Phase 5: Temporal & Workload Suite
(@xyflow/react & AntV G6)   (Kanban, Gantt, Timeline)
   │                           │
   └─────────────┬─────────────┘
                 ▼
Phase 6: Contextual Graph Analytics & Alerting Engine
   │
   ├───────────────────────────┐
   ▼                           ▼
Phase 7: SQLite Sidecar     Phase 8: 3D Spatial Universe
Collaboration Layer         (Three.js / R3F / Worker)
   │                           │
   └─────────────┬─────────────┘
                 ▼
Phase 9: Hardening, Security & Containerization
```

---

### Suggested Phase Structure

#### Phase 1: Ingestion, AST Parser Core & Canonical Data Model
- **Rationale:** All downstream visualizers and analytics depend on a reliable, strongly typed in-memory representation of GSD projects. Building this first guarantees data contract stability.
- **Delivers:**
  - `apps/server` Fastify foundation with TypeScript schemas (`zod`).
  - AST parser engine utilizing `unified`, `remark-parse`, `remark-gfm`, and `gray-matter`.
  - Canonical Project Graph schema (`MilestoneNode`, `PhaseNode`, `PlanNode`, `TaskNode`, `RequirementNode`, `ProjectEdge`).
  - Read retry backoff loop (catching Windows `EBUSY`/`EPERM`) and frontmatter validation with regex fallback.
  - Path sandboxing utility (`assertSafeWorkspacePath`) preventing directory traversal.
- **Addresses:** Strict AST Markdown & Frontmatter Parser, Non-Destructive Read-Only Guarantee.
- **Avoids:** Pitfall 1 (Partial writes & lock contention), Pitfall 6 (Path traversal), Pitfall 11 (Malformed YAML crashes), Pitfall 14 (Path slash desync).

#### Phase 2: Debounced Watcher Engine & Real-Time Streaming Bus
- **Rationale:** Connects filesystem events to real-time client push, establishing the reactive backbone before UI components are introduced.
- **Delivers:**
  - `chokidar` v4 watcher service strictly scoped to `.planning/` with non-glob regex filters.
  - Coalesced sliding-window event queue (75ms debounce, 250ms maximum cap, 300ms atomic rename `unlink` buffer).
  - Differential state engine (SHA-256 hash checking and State Ratchet delta classification).
  - Fastify SSE streaming hub (`GET /api/stream`) and WebSocket channel with monotonic event IDs, 15s heartbeats, and reconnect ring buffer.
  - Client SSE EventSource listener with exponential reconnect backoff.
- **Addresses:** Real-Time Filesystem Ingestion.
- **Avoids:** Pitfall 2 (Docker inotify dropouts), Pitfall 8 (Flapping alert storms), Pitfall 9 (Atomic rename flicker), Pitfall 10 (Linux `ENOSPC`).

#### Phase 3: Dual-Mode UI Shell, Navigation Suite & Markdown Drawer
- **Rationale:** Establishes the visual shell, theming foundations, state architecture, and detailed entity inspection drawer needed by all specialized views.
- **Delivers:**
  - `apps/web` Vite 6 + React 19 SPA shell with Tailwind CSS v4.
  - 5 theme palettes (Obsidian Dark, Crisp Paper, Terminal HUD, Cyberpunk, Blueprint) toggled via native CSS variables.
  - Dual UX operational modes: **Operate** (compact density, keyboard chords `G+K`, `G+G`, `G+T`) vs. **Read** (editorial typography, reading rhythm).
  - Global Command Palette (`Cmd+K` via `cmdk`) with fuzzy search across phases, plans, and tasks.
  - Searchable hierarchical tree and virtualized list views with Vim navigation (`J`/`K`/`H`/`L`).
  - Slide-over Markdown Preview Drawer (`shadcn/ui` Sheet) rendering syntax-highlighted code blocks (`shiki`) and DOMPurify sanitization.
  - Zustand v5 UI store + TanStack Query v5 server data cache with URL deep-linking query parameters (`?view=&phase=&focus=`).
- **Addresses:** Slide-Over Markdown Preview Drawer, Command Palette (`Cmd+K`), Hierarchical Tree/List, 5 Swappable Themes, Dual UX Modes.
- **Avoids:** Pitfall 6 (XSS in markdown preview), Pitfall 12 (Secret token leaks via regex scrubber), Pitfall 16 (CSS theme desync).

#### Phase 4: 2D Interactive Graph Visualizer (`@xyflow/react` & AntV G6)
- **Rationale:** The primary visual mental model for GSD plan execution is the Directed Acyclic Graph (DAG). Requires both high-touch card interactivity and high-density macro scaling.
- **Delivers:**
  - `@xyflow/react` canvas implementation for phase and plan execution waves (<150 nodes), featuring custom Tailwind HTML cards, interactive checkboxes, and minimap.
  - Automatic hierarchical graph layout engine integration via `@dagrejs/dagre` and Elk.
  - AntV G6 v5 Canvas/WebGL engine integration for macro multi-milestone project networks (>250 nodes) with viewport culling.
  - Smooth semantic zoom transitions between macro G6 clusters and micro React Flow plan cards.
- **Addresses:** Interactive 2D DAG Dependency Graph.
- **Avoids:** Pitfall 4 (DOM saturation & 2D layout thrashing).

#### Phase 5: Temporal Views & Resource Management (Kanban, Gantt & Workload)
- **Rationale:** Enables schedule tracking, wave parallelization, and agent capacity management once graph structures are established.
- **Delivers:**
  - Interactive Kanban Board built on `@dnd-kit/react` (React 19 native) supporting grouping by phase status, plan wave, or task state.
  - Interactive Gantt Chart with toggleable timeline scales (Hours, Days, Weeks, Waves).
  - Forward/backward pass PERT/CPM scheduling algorithm calculating slack time and highlighting critical path edges in glowing amber/red.
  - Project Roadmap Timeline with chronological milestone markers and Git Commit historical badges.
  - Workload & Agent Allocation Matrix displaying parallel workstreams, git worktrees, active AI models, and token budget smart zones.
- **Addresses:** Interactive Kanban Board, Interactive Gantt Chart, Project Timeline, Agent & Workload Matrix.
- **Avoids:** Pitfall 7 (Frontmatter vs body divergence in `STATE.md`).

#### Phase 6: Contextual Graph Analytics, Cycle Detection & Multi-Model Alerting
- **Rationale:** Audits project structure automatically, identifying execution deadlocks, orphan tasks, and bottleneck risks before agents execute plans.
- **Delivers:**
  - In-memory graph analytics engine running Tarjan's Strongly Connected Components (SCC) for circular dependency detection.
  - Boundary analysis identifying orphan (rootless) and dead-end (sinkless) plans.
  - Brandes' Betweenness Centrality algorithm highlighting structural bottleneck plans that risk execution deadlocks.
  - PERT/CPM milestone drift variance engine tracking velocity deficits and UAT verification lag.
  - Alert deduplication and fingerprinting engine with 3.5s hysteresis dampening window to prevent notification storms.
- **Addresses:** Contextual DAG Analytics & Multi-Model Alerts.
- **Avoids:** Pitfall 5 (Spurious circular dependency loops), Pitfall 8 (Notification storms during agent generation).

#### Phase 7: Non-Invasive Collaboration Sidecar & AST Anchor Cascade (SQLite)
- **Rationale:** Enables team reviews, notes, and layout customizations without ever touching or risking git merge conflicts on `.planning/` files.
- **Delivers:**
  - Embedded SQLite database running via `node:sqlite` (Node 22/24) with Drizzle ORM in WAL mode (`.planning/.gsd-viz/collab.db`).
  - Sidecar tables: `comments`, `mentions`, `annotations`, `alert_logs`, and `visual_layouts`.
  - Multi-tier AST anchor cascade engine:
    1. Content Hash Match (SHA-256)
    2. Structural AST Path (`heading[2]/list[0]`)
    3. Contextual Fuzzy Window (Levenshtein distance over surrounding lines)
    4. Line/Offset Fallback
    5. Orphan Quarantine Drawer for deleted sections.
  - Visual node pinning and custom layout coordinate persistence.
- **Addresses:** Non-Invasive SQLite Sidecar Collaboration, Team comments and annotations.
- **Avoids:** Pitfall 1 (Source-of-truth mutation / git pollution).

#### Phase 8: 3D Spatial Universe & WebGL Multi-Engine Integration
- **Rationale:** Provides the macroscopic spatial visualization differentiator, demanding dedicated WebGL context lifecycle management and worker-offloaded physics.
- **Delivers:**
  - Three.js (`three@^0.174.0`), `@react-three/fiber` v9, `@react-three/drei` v10, and `3d-force-graph` canvas.
  - Force-directed 3D cosmos layout where milestones act as gravitational planetary centers, phases orbit as spheres, and tasks form satellite constellations.
  - Offscreen Web Worker running `d3-force-3d` physics simulation, streaming coordinate buffers to the render thread via zero-copy `ArrayBuffer` transfers.
  - GPU instancing via `THREE.InstancedMesh` with distance-based Level of Detail (LOD).
  - Smooth camera Fly-To interpolation (`THREE.Vector3.lerp`) focusing on selected entities.
  - Strict WebGL context disposal manager (`disposeThreeScene`) cleaning geometries, materials, and textures upon view unmounting.
- **Addresses:** 3D Interactive Force Graph & Spatial Universe.
- **Avoids:** Pitfall 3 (WebGL context exhaustion and GPU VRAM leaks), Pitfall 4 (Infinite kinetic bounce), Pitfall 15 (Disconnected subgraph drift).

#### Phase 9: Hardening, Security Sandbox & Production Containerization
- **Rationale:** Packages the complete application into a secure, production-ready, zero-friction container and standalone distribution.
- **Delivers:**
  - Multi-stage `Dockerfile` (`node:22-bookworm-slim`) compiling frontend and backend into a single lean container.
  - Production `docker-compose.yml` mounting target `.planning/` strictly read-only (`:ro`) and SQLite data in a named volume (`gsd_viz_data`).
  - Adaptive container watcher configuration (`IS_DOCKER=true`, polling fallback interval 350ms, manual HTTP refresh route `POST /api/events/refresh`).
  - Security hardening: Content Security Policy (CSP) headers, complete path sandboxing, automated regex secret scrubber masking API keys and PATs.
  - Automated integration test suite validating Windows locks, Docker volume sync, WebGL switching, and circular detection accuracy.
- **Addresses:** Zero-friction containerization, Security sandboxing, Multi-platform support.
- **Avoids:** Pitfall 1 (Windows locks), Pitfall 2 (Docker volume sync), Pitfall 6 (Security path traversal & XSS), Pitfall 12 (Secret exposure).

---

### Phase Ordering Rationale

- **Data Integrity Before Presentation (Phases 1–2 before 3–5):** Visualizers are only as reliable as their underlying data models. Establishing fault-tolerant AST parsing and the debounced real-time event pipeline first prevents rendering partial or corrupt state.
- **Core Operational UI Before Complex Canvases (Phase 3 before 4, 7, 8):** The UI shell, theming engine, command palette, and markdown preview drawer establish the foundational state management (Zustand + TanStack Query) and design tokens utilized by all downstream canvas engines.
- **2D Workflows Before 3D Universe (Phases 4–5 before Phase 8):** Daily developer triage occurs in 2D (Kanban, DAG, Gantt). 2D flows establish the canonical graph metrics, layouts, and filters before expanding into 3D spatial WebGL coordinates.
- **Analytics & Collaboration Before 3D Polish (Phases 6–7 before Phase 8):** Graph cycle detection, bottleneck analysis, and SQLite sidecar comments enrich node metadata (e.g. node glow colors, badges, pin states) displayed in both 2D and 3D scenes.
- **Hardening & Containerization at Completion (Phase 9):** Final container packaging and security sanitization wrap the fully assembled multi-engine system, ensuring all native and containerized edge cases are verified under realistic conditions.

---

### Research Flags

#### Phases Needing Deeper Research During Planning
- **Phase 4 (2D Graph Engine):** Dynamic engine thresholding between React Flow and AntV G6 needs empirical benchmarking under React 19 to establish the exact node count cutoff (suggested 200–250 nodes) where SVG/DOM card overhead degrades 60fps pan/zoom.
- **Phase 7 (SQLite Sidecar & AST Anchors):** Multi-tier AST anchor cascade (content hash $\rightarrow$ AST path $\rightarrow$ Levenshtein fuzzy window $\rightarrow$ orphan drawer) requires edge-case testing against aggressive LLM markdown rewrites.
- **Phase 8 (3D Spatial Universe):** `@react-three/fiber` v9 and `3d-force-graph` Web Worker physics buffer transfers across React 19 concurrent boundaries require precise profiling to prevent canvas stutter and context recreation.

#### Phases with Standard Patterns (Skip Research-Phase)
- **Phase 1 (AST Parser Core):** Unified, remark-parse, remark-gfm, and gray-matter represent industry-standard markdown processing pipelines with mature patterns.
- **Phase 2 (Fastify SSE / WebSocket):** Fastify plugin architecture, `@fastify/websocket`, and Server-Sent Events follow standard HTTP event streaming practices.
- **Phase 3 (Tailwind v4 & shadcn/ui Shell):** Standard modern frontend application scaffolding using `@tailwindcss/vite` and Radix UI primitives.
- **Phase 5 (Kanban & Gantt):** Kanban patterns using `@dnd-kit/react` and standard PERT/CPM critical path algorithms are mathematically well-defined.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| **Stack** | **HIGH** | Node 22/24 LTS, Fastify 5, React 19, Vite 6, Tailwind CSS v4, and `@xyflow/react` v12 are verified with official documentation and active compatibility guides. R3F v9 and `@dnd-kit/react` compatibility details are context-verified. |
| **Features** | **HIGH** | Specifications thoroughly reconcile developer operational needs (Kanban, Gantt, DAGs) with macroscopic spatial exploration (3D universe, betweenness centrality, sidecar collaboration) based on established tools (Linear, Obsidian, Cytoscape). |
| **Architecture** | **HIGH** | Decoupled Hexagonal Reactive Observer architecture strictly honors `gsd-core` non-destructive boundaries, state machine contracts (ADR-1372, ADR-1817, ADR-3408), and high-frequency streaming performance standards. |
| **Pitfalls** | **HIGH** | All 18 failure modes and edge cases are verified against real-world Node.js filesystem semantics (Windows locks), Docker virtualization limits (WSL2/VirtioFS inotify), Three.js WebGL context lifecycle specs, and OWASP path traversal standards. |

**Overall Confidence:** **HIGH**

---

### Gaps to Address During Implementation

- **Dagre vs. Elk Layout Engine for React Flow:** Dagre is lightweight and sufficient for standard phase DAGs (<100 nodes), but complex multi-wave graphs with compound nodes may require Eclipse Layout Kernel (`elkjs`). Evaluate layout aesthetics and bundle weight during Phase 4.
- **Browser-Specific WebGL Context Limits:** While Chromium and Firefox support 16 simultaneous WebGL contexts, Safari on iOS and older integrated GPUs may restrict origins to 8. The single-canvas pool pattern implemented in Phase 8 must be strictly enforced.
- **Docker Host Notification Triggering:** While hybrid polling (`usePolling: true, interval: 350`) solves inotify dropouts inside containers, adding a lightweight CLI hook to `@opengsd/gsd-core` that calls `POST /api/events/refresh` will deliver true 0ms latency for containerized users.

---

## Sources

### Primary (HIGH Confidence)
- **`@opengsd/gsd-core` Architecture Decisions:**
  - `ADR-1372`: Canonical markdown-structure parsing — `markdown-sectionizer`
  - `ADR-1577`: Untrusted-input boundary and injection blocking
  - `ADR-1817`: `STATE.md` rebuild derivability contract
  - `ADR-3408` / `ADR-3473`: Dual-source state precedence in `STATE.md`
- **React Flow / xyflow Ecosystem:** React 19 and Tailwind v4 support validated via [React Flow Official Documentation](https://reactflow.dev) and `@xyflow/react` v12 release specifications.
- **Three.js & WebGL Resource Contracts:** Object deallocation and WebGL context loss protocols validated via [Three.js Object Disposal Manual](https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects) and Khronos WebGL specification (`WEBGL_lose_context`).
- **React Three Fiber v9:** React 19 concurrent migration guidelines verified via [R3F v9 Migration Guide](https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide).
- **Chokidar v4 & Node Filesystem:** Glob removal, fsevents deprecation, and atomic write mechanics verified via [Chokidar v4 Migration Notes](https://github.com/paulmillr/chokidar) and Node.js `fs` documentation.
- **Fastify Ecosystem:** Fastify v5 plugin lifecycle and WebSocket protocols validated via [Fastify Documentation](https://fastify.dev).

### Secondary (MEDIUM Confidence)
- **dnd-kit React 19 Rewrite:** Package migration from `@dnd-kit/core` to `@dnd-kit/react` verified via [dndkit.com guides](https://dndkit.com/react/guides/migration).
- **Drizzle ORM Native SQLite Driver:** `drizzle-orm/node-sqlite` behavior with Node.js built-in `node:sqlite` verified via [Drizzle ORM Documentation](https://orm.drizzle.team).
- **Network Analytics Algorithms:** Brandes' Betweenness Centrality ($O(V \cdot E)$), Kahn's algorithm, and Tarjan's SCC cycle detection verified via standard algorithmic literature and Cytoscape.js implementations.
- **W3C Web Annotation Data Model:** Multi-tier AST anchoring and range selector fallback cascades verified via [W3C Annotation Architecture](https://www.w3.org/TR/annotation-model/).
- **Docker Desktop Inotify Limitations:** VirtioFS and WSL2 9P cross-boundary event drops verified via Docker Desktop issue trackers (#6088, #4045).

---
*Research completed: 2026-11-10*  
*Ready for roadmap: YES*
