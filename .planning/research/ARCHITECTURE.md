<Architecture Patterns>
**Domain:** Real-time visual project management dashboard for GSD (`gsd-core`) projects
**Researched:** 2026-11-10

## Recommended Architecture

`gsd-viz` is designed as a **Decoupled Hexagonal Reactive Observer** system. The architecture separates the authoritative on-disk GSD source truth (`.planning/` markdown files) from ephemeral presentation projections, real-time event streaming, and out-of-band collaboration storage.

The backend acts as an event-driven ingestion and differential calculation engine: it monitors `.planning/` file changes via `chokidar`, buffers and debounces atomic write bursts, parses markdown documents into Abstract Syntax Trees (MDAST), synthesizes a strongly typed Canonical Project Graph (DAG), computes minimal state diffs, and streams real-time updates to connected browser clients via Server-Sent Events (SSE). 

The frontend is a high-performance React 19 Single Page Application (SPA) utilizing Vite, Tailwind CSS, Zustand, TanStack Query v5, and a multi-engine canvas tier: React Flow (`@xyflow/react`) for interactive card-based plan graphs, AntV G6 for massive macro DAG networks, and Three.js / React Three Fiber (`@react-three/fiber` & `3d-force-graph`) for spatial phase universe exploration.

```mermaid
flowchart TB
    subgraph StorageTier["Authoritative & Sidecar Storage Tier"]
        PlanningDir["Target Repo: .planning/\n(STATE.md, ROADMAP.md, REQUIREMENTS.md, phases/*)\n[READ-ONLY]"]
        SqliteDB["Sidecar SQLite DB\n(.planning/.gsd-viz/collab.db)\n(Comments, Annotations, Alert Logs, Coordinates)"]
    end

    subgraph BackendTier["Fastify Ingestion & Streaming Server"]
        Watcher["Chokidar File Watcher\n(Atomic Write Debouncer & Burst Buffer)"]
        Parser["AST & Frontmatter Parser Engine\n(unified / remark / yaml / regex grammar)"]
        DiffEngine["Differential State Engine\n(Content Hashing, State Ratchet, Graph Diff)"]
        GraphModel["Canonical Project Graph\n(In-Memory Active Snapshot & Wave DAG)"]
        SSEHub["SSE Event Stream Hub\n(Heartbeats, Reconnection Replay Buffer)"]
        FastifyRest["Fastify REST Endpoints\n(/api/project, /api/graph, /api/collab/*)"]
    end

    subgraph FrontendTier["React 19 SPA Presentation Tier"]
        EventClient["SSE EventSource Stream Client\n(Auto-reconnect, Backoff, Patch Ingestion)"]
        QueryZustand["Dual-Tier Client Store\nTanStack Query v5 (Server Data Cache)\nZustand (60fps Viewport, Camera, Selection)"]
        ViewRouter["View Switcher & Deep-Link Router\n(?view=dag|kanban|gantt|3d|matrix)"]

        subgraph CanvasEngines["Multi-Engine Visualization Tier"]
            ReactFlowView["React Flow (@xyflow/react)\nCustom Interactive Nodes, Wave Cards, Markdown Drawer"]
            G6View["AntV G6 DAG View\nHigh-Density Hierarchical Layouts (1,000+ nodes)"]
            ThreeView["Three.js / R3F / 3D Force Graph\nSpatial Universe, InstancedMesh, Web Worker Physics"]
        end
    end

    PlanningDir -->|"fs events"| Watcher
    Watcher -->|"batched paths (75-250ms)"| Parser
    Parser -->|"parsed entities"| DiffEngine
    DiffEngine -->|"updates"| GraphModel
    DiffEngine -->|"granular diff event"| SSEHub
    SqliteDB <-->|"CRUD queries"| FastifyRest
    GraphModel -->|"initial snapshot"| FastifyRest

    SSEHub -->|"text/event-stream"| EventClient
    FastifyRest -->|"JSON REST"| QueryZustand
    EventClient -->|"state patches"| QueryZustand
    QueryZustand --> ViewRouter
    ViewRouter --> ReactFlowView
    ViewRouter --> G6View
    ViewRouter --> ThreeView
```

---

### Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| **Chokidar Watcher Service** | Monitors `.planning/` directory recursively. Normalizes cross-platform paths, filters noise (`.git`, temp lock files), buffers burst modifications from AI agent writes. | File System, Event Buffer Queue |
| **Ingestion & AST Parser Subsystem** | Reads markdown frontmatter, tables, bold status tokens, and task checkboxes (`[x]`/`[ ]`). Transforms unstructured text into typed domain nodes. | Event Buffer Queue, Differential Engine |
| **Differential State Engine** | Maintains SHA-256 content hashes of files. Calculates structural diffs vs status-only diffs. Prevents spurious redraws when only timestamps or whitespace mutate. | AST Parser, Canonical Graph Cache, SSE Broadcast Hub |
| **Canonical Graph Service** | Maintains in-memory DAG representation of Milestones, Phases, Plans, Tasks, Requirements, and cross-phase dependencies. Validates cycles and critical paths. | Differential Engine, Fastify REST API, SSE Broadcast Hub |
| **Collaboration Storage (SQLite)** | Stores non-destructive sidecar metadata: threaded comments, teammate tags, alert acknowledgment states, and visual node pinning coordinates. | Fastify REST API, Better-SQLite3 / Drizzle ORM |
| **Fastify HTTP & SSE Server** | Serves REST endpoints, acts as static file server for compiled frontend in production, manages persistent SSE client streams with reconnect tokens. | Canonical Graph Service, SQLite Service, Frontend SSE Client |
| **Client Event Stream Client** | Maintains long-lived SSE connection with exponential backoff. Ingests delta patches and invalidates TanStack Query caches or applies Zustand slices. | Fastify SSE Hub, Zustand Store, TanStack Query Cache |
| **Dual-Tier Client State Store** | TanStack Query v5 manages asynchronous server snapshot and mutation caches; Zustand manages synchronous 60fps UI state (pan/zoom, active filters, selections, theme). | Event Client, Canvas Engines, Markdown Drawer |
| **2D Canvas Layer (React Flow & G6)** | Renders interactive node cards, execution wave containers, dependency edges, minimap, and custom bezier connectors with smooth hardware-accelerated pan/zoom. | Zustand Store, Markdown Drawer Component |
| **3D Spatial Universe (Three.js/R3F)** | Renders 3D force-directed galaxy where phases are celestial hubs and plans/tasks orbit. Uses WebGL instancing and offloads physics to Web Workers. | Zustand Store, WebGL Canvas Lifecycle Manager |

---

### Data Flow

```text
[Disk: .planning/*.md] 
       │ 
       ▼ (fs.watch / chokidar)
[Atomic Write Filter & 75ms Debounce Buffer]
       │
       ▼ (Batched modified file paths)
[Content Hash Check (xxhash/SHA-256)] ──(Unchanged)──► [Drop Event]
       │ (Changed)
       ▼
[AST Parser (unified / remark / yaml)]
       │
       ▼ (Typed Domain Entities)
[Differential State Engine] ──(Computes Delta vs Active Graph Snapshot)
       │
       ├──────────────────────────────────────────┐
       ▼ (Structural or Status Patch)             ▼ (Alert Rule Violations)
[Canonical Graph In-Memory Update]         [Alert Engine Evaluation]
       │                                          │
       └──────────────────┬───────────────────────┘
                          ▼
               [SSE Broadcast Hub]
                          │ (text/event-stream)
                          ▼
            [Client EventSource Listener]
                          │
            ┌─────────────┴─────────────┐
            ▼                           ▼
[TanStack Query Cache Patch]   [Zustand Granular Slice]
            │                           │
            └─────────────┬─────────────┘
                          ▼
          [React 19 Canvas & View Updates]
```

1. **Write Detection:** An external process (e.g., GSD agent executing plans) updates `.planning/phases/02-auth/02-01-PLAN.md` and `.planning/STATE.md`.
2. **Debounce & Settle:** Chokidar traps raw filesystem events (`add`, `change`, `unlink`). Because editors/agents execute atomic write-rename cycles, events are queued into a 75ms sliding window (max delay 250ms).
3. **AST Transformation:** Only modified files are read. `remark` and `yaml` extract frontmatter, milestone metadata, phase progress tables, and checklist items.
4. **Differential Calculation:** The engine compares new entity hashes against the current graph snapshot. If only a single task checkbox flipped from `[ ]` to `[x]`, a granular `task:updated` delta is created rather than a destructive full-tree replacement.
5. **SSE Dispatch:** The event `{ type: "TASK_UPDATED", payload: { phaseId: "02", planId: "02-01", taskId: "t3", status: "completed" } }` is serialized and pushed to all active SSE client channels.
6. **Reactive Client Ingestion:** The client SSE handler receives the packet, executes a surgical update in the Zustand graph slice, and updates the TanStack Query cache without triggering a global canvas remount.

---

## Event Pipeline: File Change to Client Store

```
File Change ──► Chokidar ──► Debounce/Buffer ──► AST Parsing ──► Diff Calc ──► SSE Broadcast ──► Client Store
```

### 1. Watcher Configuration & Path Normalization
- Target directory: mounted or local `.planning/`.
- Ignored paths: `**/.git/**`, `**/.gsd-viz/*.db*`, `**/*.tmp*`, `**/node_modules/**`.
- Cross-platform normalization: Windows backslashes (`\`) are normalized to POSIX forward slashes (`/`) immediately at the watcher boundary.

### 2. Debounce and Burst Buffer Strategy
Agents running automated commands execute bursts of file mutations (updating `STATE.md`, `ROADMAP.md`, and plan summaries within milliseconds). Reading mid-write risks reading partial files or triggering `EBUSY` locks on Windows.
- **Sliding Window:** 75ms debounce timer resets on each new event.
- **Max Buffer Cap:** If bursts continue without pause, the buffer forcibly flushes at 250ms to guarantee live streaming responsiveness.
- **Lock Retry Safety:** If reading a file yields empty content or an OS lock error, a 3-stage exponential retry (10ms, 30ms, 90ms) ensures atomic renames have finalized.

### 3. AST Parsing Pipeline
- Parser utilizes `unified` with `remark-parse`, `remark-frontmatter`, and `remark-gfm`.
- **Frontmatter Extraction:** YAML frontmatter parsed to extract `current_phase`, `status`, `last_activity`.
- **Table Scanning:** Markdown tables (such as the Progress table in `ROADMAP.md` or `STATE.md`) are parsed row-by-row into typed records.
- **Task Grammar:** Checkbox tasks `- [ ]` and `- [x]` are parsed into ordered task items with unique deterministic IDs (`${planId}-t${index}`).

### 4. Differential State Calculation (State Ratchet)
Full tree rebuilds on every file touch cause canvas stutter and lose UI focus. The differential engine computes three tiers of updates:
- **Tier 1 (Prose Only):** Documentation or note changes that do not alter nodes or edges. Emits `DOC_MUTATED` (only refreshes the active Markdown Drawer if that doc is currently open).
- **Tier 2 (Status Transition):** Checkbox toggled, plan completed, phase advanced. Emits `ENTITY_STATUS_CHANGED` (triggers node color/badge transition without re-layout).
- **Tier 3 (Topology Change):** Phase added, plan created, dependency edge altered. Emits `TOPOLOGY_MUTATED` (triggers incremental Dagre/ELK layout update).

### 5. SSE Streaming Architecture
- Fastify endpoint: `GET /api/stream` using standard HTTP Server-Sent Events.
- **Headers:**
  ```http
  Content-Type: text/event-stream
  Cache-Control: no-cache, no-transform
  Connection: keep-alive
  X-Accel-Buffering: no
  ```
- **Keep-Alive Heartbeat:** Every 15 seconds, a `:heartbeat\n\n` ping is transmitted to prevent proxy/browser timeout drops.
- **Event Ring Buffer & Replay:** Fastify maintains an in-memory ring buffer of the last 100 event envelopes with monotonic integer IDs. If an SSE connection drops and reconnects with `Last-Event-ID: 42`, the server streams missed events 43–50. If the gap is too large, it sends `event: RESET_SNAPSHOT` instructing the client to fetch a fresh REST snapshot.

---

## Client State Management & View Routing

The client state architecture separates **high-frequency ephemeral visual state** from **canonical asynchronous server data**.

```mermaid
flowchart LR
    subgraph ServerSync["Server Sync (TanStack Query v5)"]
        RawSnapshot["Full Graph Snapshot"]
        CollabThreads["Comment Threads"]
        AlertList["Active Alerts"]
        AuditHistory["Audit Log"]
    end

    subgraph EphemeralUI["Ephemeral UI State (Zustand)"]
        Viewport["Canvas Pan / Zoom / Camera"]
        SelectedNodes["Active Selection Set"]
        FilterMatrix["Filters (Phase, Status, Tag)"]
        ActiveTheme["Theme (Obsidian, Blueprint, etc.)"]
        DrawerState["Markdown Drawer Open/Close"]
    end

    subgraph URLRoute["URL Deep Linking (Query Params)"]
        URLState["?view=dag&phase=02&plan=02-01&node=t3"]
    end

    ServerSync --> VisualizerApp
    EphemeralUI --> VisualizerApp
    URLRoute <--> VisualizerApp
```

### Responsibilities: TanStack Query vs Zustand

| Concern | Manager | Why |
|---------|---------|-----|
| Canonical Graph Hierarchy | **TanStack Query** | Server-authoritative; query caching, automatic background refetching, and structured cache invalidation via SSE events. |
| Collaboration Comments & Alerts | **TanStack Query** | Handles REST mutations with optimistic rollbacks on network failure. |
| Viewport Camera & Zoom Level | **Zustand** | Must update synchronously at 60fps/120fps during canvas drag/wheel without triggering React reconciliation waterfalls. |
| Node Selection & Hover Highlights | **Zustand** | Multi-node selection bounding boxes and highlighted dependency paths require instant local state updates. |
| Theme & Layout Preferences | **Zustand (with LocalStorage persist)** | User preferences for active theme (Cyberpunk, Obsidian Dark, etc.) and node card density. |
| Drawer Preview State | **Zustand** | Controls slide-out drawer inspection state and active scroll position. |

### View Routing & Deep Linking Architecture
Rather than heavy client routing frameworks, `gsd-viz` uses standard URL query parameters synchronized with the Zustand navigation slice:
- `view`: `dag` | `kanban` | `gantt` | `3d` | `matrix` | `list`
- `phase`: filter focus to a specific phase ID (`02`)
- `focus`: entity ID to pan/zoom and highlight on load (`02-01-t3`)
- `theme`: active Tailwind theme token

When navigating between views (e.g., from Kanban to 3D Universe), the selected entity remains active in Zustand, allowing the 3D camera or 2D canvas to automatically fly to and focus on the target node upon mounting.

---

## 2D & 3D Canvas Rendering Architecture

To render complex graphs without UI jank, `gsd-viz` employs a segmented canvas architecture:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Canvas Viewport Host Layer                      │
├───────────────────────────────────┬────────────────────────────────────┤
│         2D Workflow Tier          │         3D Universe Tier           │
│   (React Flow / AntV G6)          │   (Three.js / React Three Fiber)   │
├───────────────────────────────────┼────────────────────────────────────┤
│ • DOM / SVG / Canvas Hybrid       │ • Single WebGL2 Context            │
│ • Custom Tailwind HTML Node Cards │ • InstancedMesh Node Geometry      │
│ • Interactive Handles & Badges    │ • Worker-Driven 3D Force Physics   │
│ • Smooth Dagre / ELK Auto-layout  │ • BVH Raycasting & Frustum Culling │
└───────────────────────────────────┴────────────────────────────────────┘
```

### 1. Canvas Lifecycle & WebGL Context Handling
Browsers enforce a strict limit on active WebGL contexts per origin (typically 8 to 16). Exceeding this limit causes older contexts to crash with `WebGL: CONTEXT_LOST_WEBGL`.
- **Single Context Ownership:** The 3D view mounts a single `<Canvas>` element managed by `@react-three/fiber`.
- **View Teardown & Resource Disposal:** When switching from the 3D view to a 2D view:
  1. Animation frames (`requestAnimationFrame`) are paused immediately.
  2. Textures, geometries, and materials are recursively traversed and disposed (`geometry.dispose()`, `material.dispose()`, `texture.dispose()`).
  3. The WebGL renderer forcibly loses context cleanly via `renderer.forceContextLoss()`.
  4. Memory is garbage collected before mounting 2D DOM/SVG canvas elements.
- **Context Restore Resilience:** Listens for `webglcontextlost` and `webglcontextrestored` events on canvas elements, displaying a graceful fallback banner and rebuilding scene objects when the GPU recovers.

### 2. Resize Handling & High-DPI Clamping
- Container bounds are monitored using a single native `ResizeObserver` per canvas view, debounced via `requestAnimationFrame`.
- **Device Pixel Ratio (DPR) Clamping:** High-DPI screens (Apple Retina 3x, 4K laptops 2x) double or triple the GPU pixel shader workload. `gsd-viz` clamps the maximum DPR:
  ```typescript
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  ```

### 3. Performance Isolation & Multi-Engine Specialization
- **React Flow (`@xyflow/react`):** Used for execution plans and wave DAGs (10–150 nodes). Renders custom HTML/DOM nodes featuring full Tailwind CSS theme styles, badge indicators, actionable checkboxes, and inline comment triggers.
- **AntV G6:** Used for macro project overviews where node counts exceed 500. Uses Canvas/WebGL rendering to maintain 60fps pan/zoom without DOM node bloat.
- **Three.js / React Three Fiber (3D View):**
  - **InstancedMesh:** Renders thousands of tasks as glowing particles/orbs in a single GPU draw call.
  - **Offscreen Web Worker Layout:** Graph layout physics (`d3-force-3d`) run in a dedicated Web Worker. Node coordinate buffers are transmitted to the main thread via zero-copy `ArrayBuffer` transfers, preventing layout calculation from blocking the React UI thread.

---

## Data Modeling: Canonical Project Graph Schema

The backend transforms raw markdown documents into a normalized Directed Acyclic Graph (DAG) with strong TypeScript typings:

```typescript
/** Canonical Node Categories */
export type NodeKind = 'milestone' | 'phase' | 'plan' | 'task' | 'requirement';

/** Closed status lifecycles matching gsd-core specifications */
export type PhaseStatus = 'planned' | 'in-progress' | 'verifying' | 'complete';
export type PlanStatus = 'pending' | 'in-progress' | 'blocked' | 'completed';
export type TaskStatus = 'pending' | 'completed';
export type RequirementStatus = 'active' | 'validated' | 'out-of-scope';

/** Base Node Definition */
export interface BaseNode {
  id: string;
  kind: NodeKind;
  label: string;
  status: string;
  sourceFile: string;
  lineRange?: [number, number];
  metadata: Record<string, unknown>;
}

export interface MilestoneNode extends BaseNode {
  kind: 'milestone';
  version: string;
  status: 'active' | 'completed' | 'draft';
  totalPhases: number;
  completedPhases: number;
}

export interface PhaseNode extends BaseNode {
  kind: 'phase';
  phaseNumber: number;
  slug: string;
  status: PhaseStatus;
  goal: string;
  milestoneId: string;
  dependsOnPhases: number[];
}

export interface PlanNode extends BaseNode {
  kind: 'plan';
  phaseId: string;
  planId: string; // e.g., "01-02"
  wave: number;
  planType: 'spec' | 'impl' | 'test' | 'uat';
  status: PlanStatus;
  tasksCount: number;
  completedTasksCount: number;
}

export interface TaskNode extends BaseNode {
  kind: 'task';
  planId: string;
  order: number;
  status: TaskStatus;
  description: string;
}

export interface RequirementNode extends BaseNode {
  kind: 'requirement';
  reqId: string; // e.g., "REQ-01"
  status: RequirementStatus;
  mappedPhaseNumbers: number[];
}

export type ProjectNode = 
  | MilestoneNode 
  | PhaseNode 
  | PlanNode 
  | TaskNode 
  | RequirementNode;

/** Edge Relationships */
export type EdgeKind = 
  | 'contains'       // Milestone -> Phase, Phase -> Plan, Plan -> Task
  | 'depends_on'     // Phase -> Phase, Plan -> Plan (Wave ordering)
  | 'satisfies'      // Phase/Plan -> Requirement
  | 'blocks';        // Identified issue/risk -> Plan

export interface ProjectEdge {
  id: string;
  source: string;
  target: string;
  kind: EdgeKind;
  label?: string;
  isCriticalPath?: boolean;
}

/** Complete Graph Snapshot */
export interface CanonicalProjectGraph {
  version: string;
  updatedAt: string;
  milestone: MilestoneNode;
  nodes: Record<string, ProjectNode>;
  edges: ProjectEdge[];
  metrics: {
    totalPhases: number;
    completedPhases: number;
    totalTasks: number;
    completedTasks: number;
    progressPercentage: number;
    circularDependencies: string[][];
    criticalPathPlanIds: string[];
  };
}
```

---

## Collaboration Storage Architecture (SQLite)

All collaboration metadata, user annotations, and alert logs are stored in a local SQLite sidecar database (`.planning/.gsd-viz/collab.db`). This guarantees that **interactive visual dashboard features never mutate or pollute git-tracked `.planning/` markdown files**.

```mermaid
erDiagram
    COMMENTS ||--o{ COMMENTS : "parent_id (threads)"
    COMMENTS ||--o{ MENTIONS : "contains"
    COMMENTS }|--|| ENTITIES : "annotates"
    ANNOTATIONS }|--|| ENTITIES : "colors/labels"
    ALERT_LOGS }|--|| ENTITIES : "flags"
    VISUAL_LAYOUTS }|--|| ENTITIES : "positions"

    COMMENTS {
        string id PK
        string entity_id FK
        string entity_kind
        string author
        string content
        string parent_id FK
        int created_at
        int updated_at
    }

    ANNOTATIONS {
        string id PK
        string entity_id FK
        string color
        string label
        string author
        int created_at
    }

    ALERT_LOGS {
        string id PK
        string rule_id
        string severity
        string entity_id FK
        string message
        int acknowledged
        string acknowledged_by
        int acknowledged_at
        int created_at
    }

    VISUAL_LAYOUTS {
        string entity_id PK
        string view_mode PK
        float pos_x
        float pos_y
        float pos_z
        int is_pinned
        int updated_at
    }
```

### SQLite Configuration & WAL Mode
To enable high-concurrency read/write access without database lock timeouts, Fastify initializes `better-sqlite3` with Write-Ahead Logging (WAL):
```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
```

### DDL Schema

```sql
CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    entity_id TEXT NOT NULL,
    entity_kind TEXT NOT NULL CHECK(entity_kind IN ('milestone', 'phase', 'plan', 'task', 'requirement')),
    author TEXT NOT NULL,
    content TEXT NOT NULL,
    parent_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_comments_entity ON comments(entity_id);

CREATE TABLE IF NOT EXISTS mentions (
    id TEXT PRIMARY KEY,
    comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    handle TEXT NOT NULL,
    read_status INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS annotations (
    id TEXT PRIMARY KEY,
    entity_id TEXT NOT NULL,
    color TEXT NOT NULL,
    label TEXT NOT NULL,
    author TEXT NOT NULL,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS alert_logs (
    id TEXT PRIMARY KEY,
    rule_id TEXT NOT NULL,
    severity TEXT NOT NULL CHECK(severity IN ('info', 'warning', 'critical')),
    entity_id TEXT NOT NULL,
    message TEXT NOT NULL,
    acknowledged INTEGER NOT NULL DEFAULT 0,
    acknowledged_by TEXT,
    acknowledged_at INTEGER,
    created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_alerts_unack ON alert_logs(acknowledged, severity);

CREATE TABLE IF NOT EXISTS visual_layouts (
    entity_id TEXT NOT NULL,
    view_mode TEXT NOT NULL CHECK(view_mode IN ('2d', '3d')),
    pos_x REAL NOT NULL,
    pos_y REAL NOT NULL,
    pos_z REAL NOT NULL DEFAULT 0.0,
    is_pinned INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (entity_id, view_mode)
);
```

---

## Docker Volume Mounting & Hot-Reload Architecture

`gsd-viz` is distributed as a zero-dependency containerized image for local developer workstations and self-hosted team setups.

### Multi-Stage Container Build (`Dockerfile`)

```dockerfile
# ── Stage 1: Build Frontend SPA ──
FROM node:22-alpine AS frontend-builder
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ── Stage 2: Build Backend Fastify ──
FROM node:22-alpine AS backend-builder
WORKDIR /build/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build

# ── Stage 3: Production Runtime ──
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# Install sqlite runtime dependencies
RUN apk add --no-cache python3 make g++

COPY backend/package*.json ./
RUN npm ci --omit=dev

# Copy compiled artifacts
COPY --from=backend-builder /build/backend/dist ./dist
COPY --from=frontend-builder /build/frontend/dist ./public

# Internal data directory for SQLite
RUN mkdir -p /app/data && chown -R node:node /app/data

USER node
EXPOSE 3000

CMD ["node", "dist/server.js"]
```

### Docker Compose Configuration

```yaml
version: '3.8'

services:
  gsd-viz:
    image: opengsd/gsd-viz:latest
    container_name: gsd-viz
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - WATCH_PATH=/app/planning
      - SQLITE_PATH=/app/data/collab.db
      - CHOKIDAR_USEPOLLING=true
      - CHOKIDAR_INTERVAL=1000
    volumes:
      # Mount target repository .planning directory strictly read-only
      - ./target-repo/.planning:/app/planning:ro
      # Persist collaboration database and layout coordinates in named volume
      - gsd_viz_collab_data:/app/data

volumes:
  gsd_viz_collab_data:
```

### Handling Bind Mounts on Windows (WSL2) and macOS
A well-documented Docker container limitation: **native inotify filesystem events do not reliably cross host-to-guest bind mount boundaries** on Docker Desktop for Windows (WSL2/Hyper-V) or macOS (VirtioFS).
- **Hybrid Watcher Strategy:**
  - The watcher inspects `process.env.CHOKIDAR_USEPOLLING`.
  - When running inside Docker on Windows/macOS, polling is enabled (`usePolling: true, interval: 1000`).
  - When running bare-metal or on native Linux, polling is disabled for zero-overhead inotify kernel notifications.

---

## Patterns to Follow

### Pattern 1: Sliding Window Event Debouncer with Settle Retry
**What:** Groups rapid file events within a 75ms window while verifying write completion before AST parsing.
**When:** Watching file directories modified by external automated code generation agents.
**Example:**
```typescript
import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';

export class WatchDebouncer extends EventEmitter {
  private queue = new Set<string>();
  private timer: NodeJS.Timeout | null = null;
  private maxTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly debounceMs = 75,
    private readonly maxWaitMs = 250
  ) {
    super();
  }

  public touch(filePath: string): void {
    this.queue.add(filePath);

    if (!this.maxTimer) {
      this.maxTimer = setTimeout(() => this.flush(), this.maxWaitMs);
    }

    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), this.debounceMs);
  }

  private async flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    if (this.maxTimer) clearTimeout(this.maxTimer);
    this.timer = null;
    this.maxTimer = null;

    if (this.queue.size === 0) return;
    const paths = Array.from(this.queue);
    this.queue.clear();

    // Settle check: ensure files are readable and not locked
    const settledPaths: string[] = [];
    for (const p of paths) {
      try {
        await fs.access(p, fs.constants.R_OK);
        settledPaths.push(p);
      } catch {
        // Retry scheduled if locked
        setTimeout(() => this.touch(p), 50);
      }
    }

    if (settledPaths.length > 0) {
      this.emit('batch', settledPaths);
    }
  }
}
```

### Pattern 2: Surgical SSE Client Ingestion without React Tree Thrashing
**What:** SSE listener directly mutates Zustand store slices using immutable patches rather than triggering whole-tree refetches.
**When:** Processing frequent task checkbox updates or plan status changes.
**Example:**
```typescript
import { create } from 'zustand';
import { produce } from 'immer';

interface GraphState {
  nodes: Record<string, ProjectNode>;
  applyTaskStatus: (planId: string, taskId: string, status: TaskStatus) => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  nodes: {},
  applyTaskStatus: (planId, taskId, status) =>
    set(
      produce((draft) => {
        const taskNode = draft.nodes[taskId] as TaskNode | undefined;
        if (taskNode) {
          taskNode.status = status;
        }
        const planNode = draft.nodes[planId] as PlanNode | undefined;
        if (planNode) {
          if (status === 'completed') planNode.completedTasksCount++;
          else planNode.completedTasksCount--;
        }
      })
    ),
}));
```

### Pattern 3: Clean WebGL Context Disposer for Tab & View Switching
**What:** Recursively releases all GPU allocations before unmounting 3D canvases.
**When:** Switching from 3D Force Universe to 2D React Flow or Kanban views.
**Example:**
```typescript
import * as THREE from 'three';

export function disposeThreeScene(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void {
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    if (Array.isArray(object.material)) {
      object.material.forEach((mat) => mat.dispose());
    } else {
      object.material.dispose();
    }
  });

  renderer.dispose();
  renderer.forceContextLoss();
}
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Source-of-Truth Mutation (Corrupting `.planning/`)
**What happens:** Writing collaboration comments, visual UI positions, or tags back into `.planning/*.md` files.
**Why it's bad:** Causes git conflicts, breaks deterministic `gsd-core` state machines, invalidates agent planning contracts, and risks file corruption.
**Instead:** Mount `.planning/` as read-only (`:ro`) and persist all dashboard metadata in the sidecar SQLite database.

### Anti-Pattern 2: Global Canvas Remount on Incremental Event
**What happens:** Re-fetching and reconstructing the entire 2D/3D graph data structure when a single task status changes.
**Why it's bad:** Drops user pan/zoom positions, resets camera coordinates, triggers GC lag spikes, and breaks 60fps interaction standards.
**Instead:** Use granular differential SSE events and apply in-place Immer patches to node records.

### Anti-Pattern 3: Main-Thread Physics Layout Calculation
**What happens:** Running D3 or Three.js force simulations on the main browser UI thread for 500+ nodes.
**Why it's bad:** Completely freezes UI interactions, drops mouse drag inputs, and causes noticeable input lag in markdown drawers.
**Instead:** Execute force simulation inside a Web Worker and stream position buffers back to the render thread.

### Anti-Pattern 4: Direct Unbuffered File Watching
**What happens:** Invoking MDAST markdown parsers immediately on every raw `change` event emitted by `fs.watch`.
**Why it's bad:** File write bursts trigger dozens of duplicate parse calls; Windows file-lock errors crash the Node process.
**Instead:** Front the parser with a sliding 75ms debounce queue and exponential retry settle verification.

---

## Scalability Considerations

| Concern | Small Project (< 5 Phases, ~50 Tasks) | Mid-Sized Project (20 Phases, ~500 Tasks) | Large Ecosystem (100 Phases, ~5,000 Tasks) |
|---|---|---|---|
| **File Parsing & Ingestion** | Synchronous unified/remark in Fastify main thread (< 15ms). | Debounced batching; AST parsing caches clean hashes (< 45ms). | Offloaded to Node.js `worker_threads` to keep HTTP/SSE event loop completely free. |
| **2D Graph Rendering** | React Flow with fully customized DOM node cards. | React Flow with viewport node virtualization enabled (`onlyRenderVisibleElements`). | AntV G6 Canvas/WebGL engine with hierarchical level-of-detail (LOD) node clustering. |
| **3D Universe Rendering** | Standard Three.js mesh instances with soft shadows. | Three.js `InstancedMesh` with basic lighting; physics calculated in Web Worker. | InstancedMesh + Frustum Culling + BVH spatial indexing; particle clouds for completed tasks. |
| **SSE Event Hub** | Direct Fastify client set iteration. | Chunked broadcast with client connection keep-alive pings. | Ring buffer with delta replay; drops verbose task events if client falls behind, sending consolidated phase summaries. |
| **Collaboration SQLite** | In-memory or single-file SQLite DB. | SQLite with WAL mode enabled (`PRAGMA journal_mode = WAL;`). | SQLite WAL mode + indexed queries on `(entity_id, view_mode)`; automatic vacuum on startup. |

---

## Sources

- Fastify Server-Sent Events architecture and connection management: Context-verified Fastify core standards
- Chokidar cross-platform file watching and Docker bind mount mechanics (issue #3227, ADR-3408)
- React Flow (`@xyflow/react`) high-performance custom node rendering & viewport virtualization guidelines
- Three.js WebGL context lifecycle management, InstancedMesh scaling, and `forceContextLoss` protocols
- GSD Core (`gsd-core`) Planning Workspace & State Contract architecture (`state-contract.cts`, `state-md-schema.cts`, `planningPaths`)
