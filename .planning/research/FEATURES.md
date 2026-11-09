<Feature Landscape>
**Domain:** Real-time visual project management dashboard for GSD (`gsd-core`) projects
**Researched:** 2026-11-10

## Executive Summary

`gsd-viz` occupies a distinct niche in developer tooling: it bridges the gap between spec-driven AI development workflows (`gsd-core` `.planning/` directory) and modern, high-performance developer dashboards (exemplified by Linear, Obsidian Canvas, and Cytoscape). 

Traditional project management tools (Jira, Asana, Monday) are decoupled from developer source repositories, requiring manual status updates and imposing high-friction form fills. Conversely, raw markdown files and CLI interfaces, while providing an uncompromised source of truth, lack immediate situational awareness for complex, multi-wave execution plans involving parallel agent workstreams, dependency graphs, and quality gates.

The feature landscape for `gsd-viz` is organized around three design pillars:
1. **Zero-Destruction Read-Only Integrity:** The dashboard serves as an authoritative inspection and navigation layer over `.planning/` and git histories. It never mutates markdown files destructively in Phase 1, guaranteeing zero risk of corrupting the underlying `gsd-core` state machine.
2. **Multi-Scale Mental Models (Operate vs. Read UX):** Developers require multiple representations of the same project graph depending on cognitive mode—dense Kanban triage for active tasks, hierarchical trees for structural verification, 2D DAGs for dependency resolution, Gantt/Timeline for critical path scheduling, and 3D force universes for macroscopic complexity inspection.
3. **Non-Invasive Sidecar Collaboration & Graph Analytics:** Collaboration (comments, annotations, team tags) and structural health metrics (circular dependencies, orphan tasks, milestone drift, betweenness bottlenecks) are computed in-memory and persisted in a lightweight SQLite sidecar, completely avoiding git pollution.

---

## Table Stakes (Must-Have MVP Features)

Table stakes are the baseline capabilities expected of any professional developer project dashboard. Omission of any item in this tier results in an incomplete developer experience.

| Feature | Why Expected | Complexity | Implementation Notes |
|---------|--------------|------------|----------------------|
| **Real-Time Filesystem Ingestion (`chokidar` + SSE)** | Developers execute GSD workflows in terminal; dashboard must reflect state shifts without manual browser refresh. | Medium | Fastify backend watching `.planning/` via `chokidar`. Debounced file-change events (75ms) streamed over Server-Sent Events (SSE) to React query cache. |
| **Strict AST Markdown & Frontmatter Parser** | `.planning` files (`STATE.md`, `ROADMAP.md`, `PLAN.md`, `REQUIREMENTS.md`, `PROJECT.md`) use structured markdown and YAML frontmatter. Must parse reliably into typed models. | Medium | AST parsing via `unified` / `remark` with `js-yaml` extraction. Validated against Zod schemas. Graceful error recovery for malformed markdown chunks. |
| **Interactive Kanban Board** | Core workflow triage format for tracking task and phase execution across lifecycle stages. | Medium | Columns partitioned by lifecycle state (`Backlog`, `Planned`, `In-Progress`, `Verification/UAT`, `Completed`). Supports filtering by phase, milestone, or assigned agent. |
| **Interactive 2D DAG Dependency Graph** | Visualizing phase waves and plan execution prerequisites is essential for preventing out-of-order execution. | High | Powered by `@xyflow/react` (React Flow) for interactive plan cards and AntV G6 for large-scale multi-wave phase networks. Includes minimap and zoom/pan controls. |
| **Slide-Over Markdown Preview Drawer** | Selecting any phase, plan, or task must reveal its raw markdown content, UAT gates, and frontmatter metadata in context. | Low | Slide-over drawer component (`shadcn/ui` Sheet) rendering formatted markdown via `react-markdown` with syntax-highlighted code blocks (`shiki`). |
| **Global Command Palette (`Cmd+K` / `Ctrl+K`)** | Developers expect keyboard-first navigation to switch views, search entities, and jump to specific phases in sub-50ms. | Low | `cmdk` component with fuzzy matching across phases, plans, requirements, and documentation anchors. |
| **Searchable Hierarchical Tree & List Views** | Rapid structural scanning of deep projects (`Milestone -> Phase -> Plan -> Task`) when 2D canvas navigation is cumbersome. | Low | Virtualized tree list (`react-virtualized` or `@tanstack/react-virtual`) handling deep nesting with expand/collapse and instant text filtering. |
| **Non-Destructive Read-Only Guarantee** | The dashboard must never overwrite or corrupt `.planning/` markdown files during rendering or inspection. | Low | Enforced at the Fastify file adapter tier: zero write routes exposed for repository planning directories; read-only file streams only. |

---

## Differentiating Features (What Makes gsd-viz Exceptional)

Differentiators elevate `gsd-viz` beyond standard issue trackers into an advanced developer cockpit specifically tailored for autonomous and agentic software engineering.

| Feature | Value Proposition | Complexity | Implementation Notes |
|---------|-------------------|------------|----------------------|
| **3D Interactive Force Graph & Spatial Universe** | Macroscopic visual comprehension of entire repository evolution, phase clusters, and agent workstreams in 3D space. | High | Built on Three.js and `@react-three/fiber` with `d3-force-3d`. Features cluster gravitational attraction, distance-based Level of Detail (LOD), and camera fly-to transitions. |
| **Dual UX Operational Modes (Operate vs. Read)** | Optimizes interface density and visual noise for the developer's current task: fast, dense keyboard execution vs. quiet, high-contrast review. | Medium | **Operate Mode:** Compact row density, high contrast badges, keyboard chords (`G+K`, `G+G`, `G+T`), 150ms micro-transitions. **Read Mode:** Expanded typography, reading rhythm, sidecar note layout, minimal peripheral controls. |
| **Swappable Theming Engine (5 Distinct Aesthetic Palettes)** | High-craft visual immersion matching developer taste (Cyberpunk, Blueprint, Obsidian Dark, Crisp Paper, Terminal HUD). | Low | Defined via CSS custom properties and Tailwind CSS color tokens. Theme toggle updates CSS variables instantly without re-rendering graph canvases. |
| **Contextual DAG Analytics & Multi-Model Alerts** | Automatically spots systemic risks before execution breaks: cyclic blockers, isolated/orphaned plans, and high-betweenness bottlenecks. | High | Graph analytics suite running Kahn’s topological sort, DFS cycle detection, and Brandes’ betweenness centrality. Emits deduplicated alert cards with drill-down actions. |
| **Non-Invasive SQLite Sidecar Collaboration & Drift Resilience** | Enables team annotations, comments, and tagging without polluting git-tracked markdown or causing merge conflicts. | High | SQLite sidecar (`better-sqlite3`) utilizing a multi-tier AST anchor cascade (Content Hash $\rightarrow$ AST Path $\rightarrow$ Context Window $\rightarrow$ Offset Fallback) to anchor comments across text edits. |
| **Agent & Workstream Workload Matrix** | Complete visibility into parallel agent workstreams, git worktrees, active AI models, and token budget smart zones. | Medium | Heatmap matrix tracking concurrent worktrees, wave dispatches, model token quotas (`workflow.smart_zone_tokens`), and execution durations. |
| **Interactive Gantt Chart with Critical Path Analysis** | Pinpoints exact execution sequences that govern total project delivery time, highlighting zero-slack blockers. | High | Forward and backward pass PERT/CPM scheduling algorithm computing Earliest/Latest Start/Finish and highlighting critical path edges in glowing amber/red. |
| **Git Milestone Time-Travel Replay** | Replay project state changes commit-by-commit to inspect how roadmaps, plans, and requirements evolved. | Medium | Git adapter reading commit trees matching `.planning/` path revisions, allowing users to scrub a timeline slider and observe graph mutations. |

---

## Anti-Features (What Explicitly NOT to Build)

Deliberately out-of-scope capabilities to keep the architecture lean, performant, and reliable.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Direct In-Place Destructive Markdown Editing (MVP)** | High risk of creating invalid frontmatter syntax, breaking `gsd-core` state machines, or causing git merge conflicts mid-execution. | Keep MVP strictly read-only for repository files. Use the local SQLite sidecar for comments, flags, and annotations. Destructive writes deferred to Phase 2. |
| **In-Browser WebAssembly (WASM) Graph Engine** | Excessive toolchain complexity, complex memory marshalling across JavaScript/WASM boundary, and bloated bundle sizes for marginal gain under 5,000 nodes. | Use optimized JavaScript/TypeScript libraries: `@xyflow/react` for custom UI cards, AntV G6 Canvas/WebGL for large DAGs, and Three.js InstancedMesh for 3D rendering (achieving 60fps at 10k nodes). |
| **Cloud-Hosted Multi-Tenant SaaS & Remote Auth** | Introduces cloud infrastructure overhead (OAuth, JWT, database clustering, multi-tenancy isolation) contrary to local-first developer ethos. | Package as a lightweight, containerized self-hosted web app (`docker-compose.yml`) or a local CLI dashboard running adjacent to the repository. |
| **Jira-Style Heavyweight Issue Tracking Bloat** | Arbitrary custom field builders, enterprise time-sheeting, approval hierarchies, and complex permission schemes dilute focus. | Strictly adhere to GSD spec-driven artifacts (`PROJECT`, `ROADMAP`, `STATE`, `PLAN`, `REQUIREMENTS`, `SUMMARY`). Every UI entity directly maps to a GSD markdown AST construct. |
| **Polling-Based Filesystem Watcher** | Synchronous disk polling causes high CPU usage, battery drain on laptops, and latency in update propagation. | Utilize native OS filesystem events via `chokidar` (FSEvents on macOS, ReadDirectoryChangesW on Windows, inotify on Linux) piped through SSE. |

---

## Detailed View-by-View Specifications

### 1. Kanban Board View (`src/views/kanban/`)
- **Mental Model:** Immediate operational awareness of work-in-progress, bottlenecks, and verification queues.
- **Grouping Modes:**
  1. *By Phase Lifecycle Status:* `Backlog` $\rightarrow$ `Discussing` $\rightarrow$ `Planning` $\rightarrow$ `Executing` $\rightarrow$ `Verifying (UAT)` $\rightarrow$ `Complete`.
  2. *By Plan Wave:* Grouped into horizontal execution waves (Wave 1, Wave 2, Wave 3) showing parallelization candidates.
  3. *By Task State:* Individual plan tasks categorized into `To Do`, `In Progress`, `Done`.
- **Card Content & Anatomy:**
  - Header: Phase/Plan ID (e.g., `03-database-sync`), title, and active workstream badge.
  - Body: Summary line, completion progress bar (e.g., `4/6 tasks`), and requirement tags (`REQ-AUTH-01`).
  - Footer: Assigned agent/model badge (e.g., `gsd-executor / sonnet-3.7`), gate verdict (`PASSED`, `PENDING`), and comment count icon.
- **Interaction & Controls:**
  - Click card to open slide-over Markdown Preview Drawer.
  - Multi-filter bar: Filter by milestone, tag, status, or search query.
  - Visual swimlanes toggleable by phase or agent.

### 2. Interactive Gantt Chart View (`src/views/gantt/`)
- **Mental Model:** Temporal and dependency-constrained execution planning.
- **Timeline Scales:** Toggleable between `Hours`, `Days`, `Weeks`, and `Sprint/Phase Waves`.
- **Core Capabilities:**
  - **Dependency Edges:** Visual bezier curves linking prerequisite tasks to downstream tasks (Finish-to-Start relationships).
  - **Critical Path Highlighting:** Automated detection of the zero-slack path through the graph; critical nodes and connecting edges render with distinct accent colors (e.g., pulsing amber or neon red).
  - **Planned vs. Actual Delta Bars:** Displaying original estimated window versus actual git commit execution window.
  - **Milestone Dividers:** Vertical timeline ribbons marking target delivery gates and UAT checkpoints.
- **Interaction:**
  - Hovering over a dependency edge highlights all connected ancestors and descendants.
  - Click any bar to jump to the corresponding line in `ROADMAP.md` or `PLAN.md`.

### 3. Project Timeline View (`src/views/timeline/`)
- **Mental Model:** Linear-style high-level roadmap execution stream.
- **Visual Presentation:**
  - Continuous horizontal or vertical chronological rail depicting milestone progressions and phase completions.
  - Phase node checkpoints with status indicator rings (green check for verified, blue pulse for running, grey for backlog).
  - Real-time Git Commit markers overlaid directly onto the timeline, showing code changes linked to phase plans.
- **Key Features:**
  - Time-Travel Scrubbing: Drag a historical playhead to view past snapshot states of the project.
  - Velocity indicator: Historical execution pace (plans completed per week) extrapolated forward to show estimated completion dates.

### 4. Workload & Agent Allocation Matrix (`src/views/workload/`)
- **Mental Model:** Concurrency and resource utilization across AI agents, models, and local git worktrees.
- **Grid Layout:**
  - **Rows:** Active agent roles (`gsd-planner`, `gsd-executor`, `gsd-code-reviewer`, `gsd-doc-writer`) or git worktree paths.
  - **Columns:** Execution waves or calendar timeline slots.
- **Metrics Displayed:**
  - Number of concurrent active plans per agent.
  - Smart-Zone Token Budget: Gauge showing context window utilization and token consumption thresholds against `workflow.smart_zone_tokens`.
  - Parallel worktree conflicts: Visual alerts if two agents are assigned to intersecting directories.
- **Filtering:** Toggle between active workstreams, completed runs, and queued dispatches.

### 5. Hierarchical Tree & Searchable List View (`src/views/tree/`)
- **Mental Model:** High-density, keyboard-driven navigation for systematic audits and deep folder exploration.
- **Structural Hierarchy:**
  ```text
  Project: gsd-viz
  └── Milestone: v1.0.0
      ├── Phase 01: Core Architecture & Ingestion
      │   ├── Plan 01: Fastify Backend & Chokidar Watcher [COMPLETE]
      │   │   ├── Task 1: Initialize server configuration (STATE.md)
      │   │   └── Task 2: Implement SSE event bus
      │   └── Plan 02: AST Markdown & Frontmatter Parsers [IN-PROGRESS]
      └── Phase 02: 2D/3D Visualization Suite
  ```
- **Interactions:**
  - Vim-style keyboard navigation (`J` down, `K` up, `H` collapse, `L` expand, `Enter` inspect).
  - Type-ahead fuzzy search that filters tree branches while retaining parent contextual paths.
  - Export tree structure to JSON or clipboard markdown summary.

### 6. 2D Interactive Graph Visualizer (`src/views/graph2d/`)
- **Mental Model:** Visualizing topological dependencies, execution waves, and requirement traceability.
- **Dual Engine Architecture:**
  - **React Flow (`@xyflow/react`):** Used for deep inspection of individual phases and plans. Nodes render as rich HTML cards containing checklists, badges, and action menus.
  - **AntV G6:** Used for macro-level repository graphs with hundreds of nodes. Employs Sugiyama hierarchical DAG layouts, edge bundling, and WebGL rendering for butter-smooth 60fps panning.
- **Edge Semantics:**
  - Solid arrows: Hard dependencies (Node B cannot start until Node A completes UAT).
  - Dashed lines: Soft requirement traces (Requirement $\rightarrow$ Plan implementation).
  - Red flashing edges: Circular dependency violations detected by graph analytics.
- **Navigation Aids:** Minimap in lower corner, auto-layout repositioning button (Dagre / Elk layout engine), fit-to-view (`Space` or `F`).

### 7. 3D Spatial Universe (`src/views/universe3d/`)
- **Mental Model:** Immersive spatial representation of project complexity, clustering, and health.
- **Scene Architecture (Three.js / React Three Fiber):**
  - **Spatial Topology:** Force-directed 3D layout (`d3-force-3d`) where milestones act as gravitational planetary centers, phases orbit as primary spheres, and plans form satellite constellations.
  - **Visual Coding:**
    - Node scale corresponds to plan complexity (task count / LOC changes).
    - Node color/glow corresponds to health: vibrant cyan/emerald for healthy/completed, glowing amber for in-progress, pulsing crimson for blocked or circular tasks.
    - Particle links: Dynamic glowing particles flowing along directed edges indicating active execution waves.
  - **Performance Optimizations:**
    - `THREE.InstancedMesh` for rendering thousands of nodes in a single GPU draw call.
    - Distance-based Level of Detail (LOD): Far-field camera displays simplified glowing particles; near-field displays textured geometric nodes with spatial HTML floating labels.
  - **Camera Controls:** Smooth Fly-To interpolation (`THREE.Vector3.lerp`) upon selecting any node, smoothly orbiting the target node at a fixed inspection distance.

---

## Contextual Analytics & Alerting Models

`gsd-viz` incorporates an in-memory graph analysis engine that evaluates the parsed project AST on every filesystem change, identifying structural anomalies and execution blockers before they cascade.

```text
 ┌──────────────────────────────────────────────────────────────────────────┐
 │                         Graph Analytics Engine                           │
 ├───────────────────┬───────────────────┬───────────────────┬──────────────┤
 │   Cycle Detector  │  Orphan Detector  │   Betweenness     │ Drift Engine │
 │  (Kahn's / DFS)   │ (Degree Filter)   │ (Brandes' Metric) │ (PERT / CPM) │
 └─────────┬─────────┴─────────┬─────────┴─────────┬─────────┴──────┬───────┘
           │                   │                   │                │
           ▼                   ▼                   ▼                ▼
 ┌──────────────────────────────────────────────────────────────────────────┐
 │                    Alert Consolidation & Deduplication                   │
 │   - Group by root entity    - Debounce (250ms)    - Rank by Severity     │
 └────────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
                        UI Alert Banner & Card Badges
```

### 1. Circular Dependency Detection
- **Algorithm:** Depth-First Search (DFS) with active recursion stack tracking, verified via Kahn’s Topological Sort algorithm.
- **Trigger:** When node $A$ directly or transitively requires node $B$, and node $B$ requires node $A$.
- **Alert Severity:** `CRITICAL`.
- **UI Treatment:** Affected nodes pulse in warning red; circular edges are highlighted; alert drawer displays exact cycle loop (e.g., `Phase 02 -> Phase 04 -> Phase 02`) with recommended edge removal.

### 2. Orphan and Dead-End Task Detection
- **Algorithm:** In-degree and out-degree boundary analysis.
- **Conditions:**
  - *Orphan (Rootless Task):* In-degree $= 0$, but task is not designated as an entry-point seed or initial phase.
  - *Dead-End (Sinkless Task):* Out-degree $= 0$, but task delivers artifacts that are never consumed by subsequent plans or verification gates.
- **Alert Severity:** `MEDIUM`.
- **UI Treatment:** Warning icon on node; suggestion to link task to an overarching roadmap phase or mark as standalone utility.

### 3. Structural Bottleneck & Betweenness Centrality
- **Algorithm:** Brandes’ Algorithm for shortest-path betweenness centrality:
  $$C_B(v) = \sum_{s \neq v \neq t} \frac{\sigma_{st}(v)}{\sigma_{st}}$$
- **Significance:** Nodes with abnormally high betweenness centrality represent single points of failure. If an agent stalls on this node, a large subtree of subsequent execution waves deadlocks.
- **Alert Severity:** `HIGH` (informational warning during planning phase).
- **UI Treatment:** High-coupling badge displayed on node card; visual suggestion to decompose the plan into independent sub-plans.

### 4. Milestone & Execution Drift Modeling
- **Algorithm:** PERT/CPM variance analysis comparing target milestone deadlines in `ROADMAP.md` against completed task velocity.
- **Metrics Tracked:**
  - Verification lag: Number of completed plans awaiting UAT gate evaluation (`STATE.md`).
  - Velocity deficit: Rate of task completion versus remaining roadmap scope.
- **Alert Severity:** `HIGH` when estimated completion date surpasses target milestone boundary.

### 5. Alert Deduplication & Fingerprinting Engine
- **Problem:** Filesystem changes emit bursts of file write events, which could generate duplicate alert spam.
- **Mitigation:**
  - Each alert generates an immutable fingerprint: `hash(rule_id, affected_node_ids, root_cause_hash)`.
  - Alerts are debounced over a 250ms window.
  - Related alerts are consolidated under parent entities (e.g., 5 orphan tasks in Phase 03 roll up into one expandable alert: *"Phase 03 contains 5 unlinked tasks"*).

---

## Non-Invasive Collaboration & Sidecar Annotation Layer

Collaboration in `gsd-viz` (comments, review notes, team assignments) must never contaminate `.planning/` files tracked by git. Doing so would risk merge conflicts when multiple developers or AI agents execute commands simultaneously.

### Architecture & SQLite Schema
All collaborative metadata is stored in a local SQLite database (`.planning/.gsd-viz.db` or user app data directory) running via `better-sqlite3`.

```text
 ┌───────────────────────┐                        ┌───────────────────────┐
 │   .planning/*.md      │ ──[AST Parser]───────> │ Memory AST Graph      │
 │ (Read-Only Git Truth) │                        │ (Nodes & Slugs)       │
 └───────────────────────┘                        └──────────┬────────────┘
                                                             │ Anchors
                                                             ▼
 ┌────────────────────────────────────────────────────────────────────────┐
 │                      Local SQLite Sidecar Store                        │
 │  • documents (id, file_path, content_hash)                             │
 │  • annotations (id, doc_id, ast_path, exact_text, body, author)        │
 │  • threads (id, annotation_id, status, resolved_by)                    │
 └────────────────────────────────────────────────────────────────────────┘
```

#### Database Schema
```sql
CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT UNIQUE NOT NULL,
    content_hash TEXT NOT NULL,
    last_indexed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS annotations (
    id TEXT PRIMARY KEY,
    document_id INTEGER NOT NULL,
    author TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    -- Multi-tier AST anchoring fields
    ast_path TEXT NOT NULL,          -- e.g. "root/heading[1]/paragraph[0]"
    node_type TEXT NOT NULL,          -- "heading", "task", "table_row", "badge"
    exact_text TEXT NOT NULL,         -- Exact markdown text snippet
    prefix_context TEXT,              -- 40 characters preceding anchor
    suffix_context TEXT,              -- 40 characters following anchor
    content_hash TEXT NOT NULL,       -- SHA-256 of exact_text
    start_line INTEGER,
    end_line INTEGER,

    FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS annotation_threads (
    id TEXT PRIMARY KEY,
    annotation_id TEXT NOT NULL,
    author TEXT NOT NULL,
    reply_body TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(annotation_id) REFERENCES annotations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_annotations_doc ON annotations(document_id);
CREATE INDEX IF NOT EXISTS idx_annotations_hash ON annotations(content_hash);
```

### Multi-Tier AST Anchor Cascade (Preventing Position Drift)
When a developer edits `ROADMAP.md` in an external editor, line numbers change immediately. To prevent annotations from shifting or breaking, the system evaluates anchors in a cascading sequence:

1. **Tier 1 — Content Hash Match:** The engine searches for an AST node matching the exact `content_hash`. If found (even if moved to another section or line), the annotation re-anchors seamlessly.
2. **Tier 2 — Structural AST Path:** If text was slightly revised, the engine checks whether the node at `ast_path` (e.g., `heading[2] -> list[0] -> item[3]`) matches the general structure.
3. **Tier 3 — Contextual Fuzzy Window:** Uses `prefix_context` and `suffix_context` with Levenshtein distance matching across the surrounding 10 lines to re-locate modified sentences.
4. **Tier 4 — Line/Offset Fallback:** If the document has not changed (`content_hash` of document unchanged), raw line/offset indices are used directly.
5. **Orphan Quarantine Drawer:** If the annotated section was deleted entirely, the annotation is flagged as `detached` and presented in an "Orphaned Review Notes" drawer, preventing data loss without displaying broken markers on the canvas.

---

## UI Themes & Dual Operational Modes

### Dual Operational Standards

#### 1. Operate Mode (The Developer Cockpit)
- **Target Persona:** Engineer triaging active phase dispatches, diagnosing failures, checking agent workstreams.
- **Design Rules:**
  - High data density: 24–32px table rows, compact pill tags, 12px monospaced metadata fonts.
  - Zero decorative fluff: Shadows and animations minimized.
  - Keyboard chord navigation: Full navigation achievable without mouse (`G+K` for Kanban, `G+G` for 2D Graph, `G+T` for Timeline, `J/K` for row traversal).
  - Sub-150ms feedback: Filter changes, search results, and node clicks resolve instantaneously.

#### 2. Read Mode (The Strategic Reviewer)
- **Target Persona:** Project lead or developer performing deep documentation audits, reviewing UAT results, or presenting milestone progress.
- **Design Rules:**
  - High legibility: Generous vertical padding, 16px body font, optimal 65-character line lengths.
  - Formatted markdown typography: Beautiful callouts, formatted code blocks with syntax highlighting, cleanly aligned tables.
  - Distraction-free: Peripheral toolbars and minimaps collapse into unobtrusive floating controls.

### Swappable Theme Palettes

| Theme Name | Visual Character | Key Colors | Ideal For |
|------------|------------------|------------|-----------|
| **Obsidian Dark** | Deep charcoal/pitch canvas with muted slate borders and crisp violet/cyan accents. | Canvas: `#0d1117`, Surface: `#161b22`, Border: `#30363d`, Primary: `#58a6ff` | Default long-session developer workflow; reduces eye strain. |
| **Crisp Paper** | High-contrast editorial white canvas with crisp ink-black typography and subtle slate boundaries. | Canvas: `#ffffff`, Surface: `#f6f8fa`, Border: `#d0d7de`, Primary: `#0969da` | Read mode, documentation inspection, executive presentations. |
| **Terminal HUD** | Retro monospaced aesthetic with phosphor green on deep black, bordered by angular technical brackets. | Canvas: `#0a0e0a`, Surface: `#121a12`, Text: `#33ff33`, Accent: `#00ff66` | Live execution monitoring, CLI vibe, telemetry stream tracking. |
| **Cyberpunk** | High-contrast neon noir featuring dark slate background with electric cyan, neon magenta, and radioactive yellow highlights. | Canvas: `#0f051d`, Surface: `#1b0d3a`, Accent: `#00f0ff`, Hot: `#ff007f` | 3D Spatial Universe exploration, high-energy planning sessions. |
| **Blueprint** | Precision drafting aesthetic with navy background, subtle white grid lines, and crisp architectural chalk text. | Canvas: `#0c2340`, Surface: `#133560`, Grid: `rgba(255,255,255,0.08)`, Chalk: `#e2e8f0` | Gantt critical path analysis and architectural dependency reviews. |

---

## Feature Dependencies & Architectural Sequencing

```text
┌────────────────────────────────────────────────────────┐
│ Phase 01: Core Ingestion & AST Parsing                 │
│ • Chokidar Watcher Engine                              │
│ • Markdown & Frontmatter AST Parsers                   │
│ • Fastify SSE Real-Time Event Bus                      │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ Phase 02: Core Navigation & Multi-View Suite           │
│ • Kanban Board (Phase / Plan / Task)                   │
│ • Hierarchical Tree & Searchable List                  │
│ • Markdown Slide-Over Preview Drawer                   │
│ • Global Command Palette (Cmd+K)                       │
└──────────────────────────┬─────────────────────────────┘
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
┌────────────────────────────┐ ┌────────────────────────────┐
│ Phase 03: 2D Graph Engine  │ │ Phase 04: Temporal Views   │
│ • React Flow Plan Cards    │ │ • Interactive Gantt Chart  │
│ • AntV G6 Macro DAG Layout │ │ • Project Roadmap Timeline │
│ • Cycle & Dependency Edges │ │ • Critical Path (PERT/CPM) │
└────────────┬───────────────┘ └─────────────┬──────────────┘
             │                               │
             └───────────────┬───────────────┘
                             ▼
┌────────────────────────────────────────────────────────┐
│ Phase 05: Contextual Analytics & Multi-Model Alerting  │
│ • Cycle Detection & Orphan Identification              │
│ • Betweenness Centrality Structural Bottlenecks        │
│ • Milestone Drift Velocity Modeling                    │
│ • Alert Deduplication & Fingerprint Bus                │
└──────────────────────────┬─────────────────────────────┘
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
┌────────────────────────────┐ ┌────────────────────────────┐
│ Phase 06: Local Sidecar    │ │ Phase 07: 3D Spatial       │
│ Collaboration Layer        │ │ Universe & Workload Matrix │
│ • SQLite Database Store    │ │ • Three.js / R3F Canvas    │
│ • Multi-Tier AST Anchors   │ │ • d3-force-3d Physics Sim  │
│ • Comments, Tags, Threads  │ │ • Agent & Worktree Matrix  │
└────────────────────────────┘ └────────────────────────────┘
```

---

## MVP Recommendation & Delivery Roadmap

### Recommended MVP Scope (Phases 1–3)
To deliver immediate developer utility while ensuring architectural integrity, the initial MVP must prioritize:
1. **Robust Ingestion:** Fastify + `chokidar` + SSE pipeline streaming `.planning/` changes in under 100ms.
2. **Core Operational Views:**
   - Kanban Board for tracking phase and task progress.
   - 2D React Flow Graph for understanding plan dependencies.
   - Slide-over Markdown Preview Drawer for reading specs and gate conditions.
   - Command Palette (`Cmd+K`) for rapid keyboard navigation.
3. **Dual Mode Design Foundations:** Obsidian Dark and Crisp Paper themes with Operate vs. Read toggle.

### Phase 2 Expansion (Differentiators & Temporal Views)
- Interactive Gantt chart with automated critical path calculations.
- Contextual Graph Analytics Engine (circular blocker warnings, orphan detection, betweenness bottlenecks).
- SQLite Sidecar Collaboration (resilient AST annotations, team comments).

### Phase 3 Polish (Spatial Universe & Agent Telemetry)
- 3D Force-Directed Spatial Universe (`@react-three/fiber` + `3d-force-graph`).
- Agent Workload & Concurrency Matrix tracking worktrees and token budget smart zones.
- Git Commit Time-Travel Replay scrubber.

---

## Sources & Industry References

- **Linear App Architecture & UX:** Keyboard-first interaction chords, optimistic UI updates, and roadmap data synchronization ([linear.app](https://linear.app)).
- **Obsidian Canvas & Markdown ASTs:** Unist/MDAST hierarchical syntax representation and non-destructive external metadata handling ([obsidian.md](https://obsidian.md)).
- **Cytoscape & Gephi Network Analytics:** Graph topology metrics, Brandes' Betweenness Centrality algorithm, and Kahn's topological sorting for DAGs.
- **Three.js & React Three Fiber Ecosystem:** InstancedMesh rendering strategies, distance-based LOD management, and `d3-force-3d` physics simulation.
- **W3C Web Annotation Data Model & Range Anchoring:** Multi-tier fallback cascades for robust text anchoring across evolving documents ([w3.org/TR/annotation-model](https://www.w3.org/TR/annotation-model/)).
- **`@xyflow/react` & AntV G6:** Modern web graph canvas engineering, custom React node wrappers, and WebGL-accelerated large network layouts.
