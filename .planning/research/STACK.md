# Technology Stack & Ecosystem Architecture
**Project:** `gsd-viz` (Real-Time Visual Management Dashboard for GSD Projects)  
**Researched:** 2026-11-10  
**Domain:** Real-Time Visual Project Management, AST Markdown Analysis & 2D/3D Interactive Visualization  
**Status:** Recommended & Verified

---

## Executive Technology Selection & Rationale

`gsd-viz` is an interactive visualization and project inspection dashboard designed to parse, monitor, and render `.planning/` directory artifacts from `@opengsd/gsd-core` repositories. It operates as a local workstation web application or containerized sidecar.

### Core Architectural Mandates
1. **Source-of-Truth Non-Destructiveness:** The application inspects `.planning` markdown and frontmatter files without risk of corruption. All write operations (user comments, tags, UI layouts) are decoupled into a dedicated SQLite database.
2. **Sub-200ms Latency on File Changes:** Instant visual updates when files are modified by GSD agents or developers via an event-driven push architecture (`chokidar` -> Fastify WebSocket/SSE -> Zustand store).
3. **Zero-Friction Containerization:** Multi-stage Docker builds that compile and deploy reliably across ARM64 (Apple Silicon) and x86_64 without native C++ compilation failures.
4. **Hybrid 2D/3D Visualization:** React Flow (`@xyflow/react`) for semantic interactive workflow cards; AntV G6 for large-scale DAG dependency graphs; Three.js / React Three Fiber (`@react-three/fiber`) & `3d-force-graph` for 3D spatial phase topologies.

---

## Recommended Stack Matrix

### Core Frameworks & Runtime

| Layer | Technology | Recommended Version | Purpose | Selection Rationale |
|---|---|---|---|---|
| **Runtime** | Node.js | `>=22.12.0` (LTS) / `24.x` | Backend runtime & CLI execution | Matches `gsd-core` Node baseline; provides native `node:sqlite`, native RegExp enhancements, and high-performance WebStreams. |
| **Backend Server** | Fastify | `^5.2.0` | HTTP, WebSocket & SSE server | Up to 2x faster than Express, native TypeScript types, async plugin lifecycle architecture, seamless WebSocket/SSE integration. |
| **Frontend Framework** | React | `^19.0.0` | User interface layer | Concurrent rendering, modern Actions, optimized memoization, official support in all selected graph libraries. |
| **Build Tooling** | Vite | `^6.2.0` | Frontend dev server & bundler | Instant HMR, native ESM dev server, first-class Tailwind CSS v4 support via `@tailwindcss/vite`. |
| **Type System** | TypeScript | `^5.8.0` | Static typing across full monorepo | Strict type guarantees across AST parsing schemas, WebSocket IPC, and graph node data payloads. |
| **Monorepo Manager** | npm workspaces / pnpm | `^10.0.0` / `^9.15.0` | Workspace orchestration | Simple package separation between `/apps/web`, `/apps/server`, and `/packages/shared-types`. |

---

## Frontend Architecture & Packages

### 1. Styling & Design System
* **Tailwind CSS v4 (`tailwindcss@^4.0.0` & `@tailwindcss/vite@^4.0.0`):**
  * **Why v4 over v3:** Tailwind v4 moves to an engine written in Rust/LightningCSS with CSS-first configuration (`@import "tailwindcss";`), eliminating `tailwind.config.js`. It cuts build and HMR times by over 70%.
  * **Theme System:** Native CSS custom properties define the 5 project themes (*Cyberpunk*, *Blueprint*, *Obsidian Dark*, *Crisp Paper*, *Terminal HUD*). Switching themes requires updating a `data-theme` attribute on the root HTML element.
* **Component Library: `shadcn/ui` with Radix UI Primitives:**
  * Uses Tailwind v4 native CSS variables.
  * Primitives required: `@radix-ui/react-dialog`, `@radix-ui/react-popover`, `@radix-ui/react-tooltip`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tabs`, `@radix-ui/react-scroll-area`.
* **Icons:** `lucide-react` (`^1.16.0`).

### 2. 2D Graph Visualizations
* **Interactive Node/Card Flows: `@xyflow/react` (`^12.4.0`):**
  * **Role:** Phase cards, task dependency drill-downs, plan DAGs with custom interactive React DOM nodes (e.g. task checkboxes, agent badges, expandable summary drawers).
  * **React 19 Compatibility:** Fully validated. Uses Zustand internally with `use-sync-external-store`.
  * **Key Features Used:** MiniMap, Controls, Background grid, custom node handles, automatic layout via Dagre (`@dagrejs/dagre`).
* **High-Density Network Graphs: AntV G6 (`@antv/g6@^5.0.0`):**
  * **Role:** Full-scale multi-milestone dependency networks containing 500+ nodes where canvas/WebGL performance outclasses DOM-based nodes.
  * **React Integration:** `@antv/g6-extension-react` (`^0.1.0`) enables custom node rendering inside G6 canvas containers.

### 3. 3D Spatial & Force-Directed Graphs
* **3D Universe & Force Topologies: `react-force-graph-3d` (`^1.26.0`) & `3d-force-graph` (`^1.77.0`):**
  * **Role:** 3D force-directed phase cosmos displaying cross-phase coupling, milestone clusters, and orphaned task clouds.
  * **Rendering Engine:** WebGL via Three.js (`three@^0.174.0`).
  * **React 19 Compatibility:** Peer dependency declared as `"react": "*"`. Safe for direct consumption in React 19 client components.
* **Custom 3D Spatial Canvas: `@react-three/fiber` (`^9.0.0`) & `@react-three/drei` (`^10.0.0`):**
  * **Role:** Freeform 3D inspection views, spatial milestone layers, interactive cameras with orbit controls.
  * **Crucial Rule:** Must use R3F v9 (R3F v8 strictly supports React 18 and breaks on React 19).

### 4. Kanban & Gantt Views
* **Kanban Drag-and-Drop: `@dnd-kit/react` (`^0.1.0`):**
  * **Crucial Upgrade Notice:** Older `@dnd-kit/core` and `@dnd-kit/sortable` (v6.x) fail under React 19 due to peer dependency mismatches. The modern `@dnd-kit/react` package was rewritten specifically for modern React concurrent rendering and React 19.
* **Gantt / Timeline: SVAR React Gantt (`wx-react-gantt` / `@svar/react-gantt` `^2.1.0`) or Custom Visx Timeline:**
  * **Role:** Interactive timeline by phase, estimated plan dates, and task durations.
  * **Alternative:** Custom lightweight SVG Gantt rendered using `@visx/scale` and `@visx/shape` for total styling control under Tailwind CSS.

### 5. Client State & Real-Time Sync
* **High-Frequency UI State: `zustand` (`^5.0.3`):**
  * Manages active view, filter states, selected node inspection drawers, active theme, and zoom/pan coordinates.
  * **React 19 Best Practice:** Must use `useShallow` from `zustand/shallow` to prevent selector re-render loops.
* **Server State & Cache: `@tanstack/react-query` (`^5.66.0`):**
  * Caches REST queries (initial full repository snapshot, commit history, historical metrics).
  * Automatically invalidated upon incoming WebSocket file-change events.

---

## Backend Architecture & Packages

### 1. HTTP Server & Real-Time Transport
* **Framework: `fastify` (`^5.2.0`):**
  * High-throughput routing with schema validation via `zod` (`zod-to-json-schema` or `fastify-type-provider-zod`).
* **WebSocket Integration: `@fastify/websocket` (`^11.0.0`):**
  * Powered by `ws` (`^8.18.0`). Delivers two-way channel for real-time file change events, comment notifications, and client ping-pong health checks.
* **Server-Sent Events (SSE): `@fastify/sse-v2` (`^4.0.0`) or native Fastify reply stream:**
  * Lightweight alternative for clients running in restricted proxy environments that block persistent WebSockets.
* **CORS & Static Serving:**
  * `@fastify/cors` (`^10.0.0`) for development Vite proxying.
  * `@fastify/static` (`^8.0.0`) for serving compiled Vite assets in standalone single-container production mode.

### 2. File System Monitoring: `chokidar` v4
* **Package: `chokidar` (`^4.0.3`):**
  * **Critical Breaking Change in v4:**
    1. **Glob support was completely removed** from `chokidar.watch()`. Passing patterns like `.planning/**/*.md` throws or fails silently in v4.
    2. Instead, watch root directories directly and pass a regular expression or predicate function into `ignored`.
    3. `fsevents` native dependency was dropped in v4, removing native compilation issues on macOS/Docker.
  * **Implementation Blueprint:**
    ```typescript
    import chokidar from 'chokidar';
    import path from 'node:path';

    export function initPlanningWatcher(planningDir: string, onFileChange: (filePath: string, event: string) => void) {
      const watcher = chokidar.watch(planningDir, {
        persistent: true,
        ignoreInitial: true,
        // Only accept .md and .json files; ignore everything else
        ignored: (filePath, stats) => {
          if (!stats) return false;
          if (stats.isDirectory()) return false;
          return !/\.(md|json)$/i.test(filePath);
        },
        awaitWriteFinish: {
          stabilityThreshold: 150,
          pollInterval: 50,
        },
      });

      watcher
        .on('add', (p) => onFileChange(p, 'add'))
        .on('change', (p) => onFileChange(p, 'change'))
        .on('unlink', (p) => onFileChange(p, 'unlink'));

      return watcher;
    }
    ```

### 3. Database Layer: Embedded SQLite
* **Primary Recommendation: Node.js Built-in `node:sqlite` with `drizzle-orm`:**
  * **Why `node:sqlite`:** Available natively in Node.js `>=22.5.0` (standard in Node 24). It contains zero C++ dependencies and requires no `node-gyp` or python build tools inside Docker images.
  * **ORM: `drizzle-orm` (`^0.39.0`) with `drizzle-orm/node-sqlite`:**
    * Type-safe schema definition, instant synchronous reads/writes, zero-latency local queries.
    * Schema handles: `comments`, `annotations`, `node_bookmarks`, `alert_dismissals`.
* **Alternative Considered: `better-sqlite3` (`^11.8.0`):**
  * While mature and battle-tested, `better-sqlite3` requires compiling native C++ binaries (`node-gyp`), adding ~150MB of build tools to Dockerfiles and occasionally breaking on non-standard architectures.
  * *Verdict:* Use `node:sqlite` for friction-free Docker containers. Fall back to `better-sqlite3` only if older Node <22 environments must be supported.

---

## Markdown & AST Parsing Pipeline

The `.planning/` directory contains documents that follow structured formats:
* `PROJECT.md` (metadata, vision, scope, constraints)
* `ROADMAP.md` (phases, milestones, phase dependency lists)
* `STATE.md` (active milestone, current phase, velocity, blocking items)
* `PLAN.md` (task checklists, frontmatter status, dependencies)
* `REQUIREMENTS.md` (validated/active/deferred requirement matrices)
* `SUMMARY.md` (outcomes, artifacts, validation results)

### Recommended Parsing Toolchain

| Purpose | Library | Version | Role & Advantage |
|---|---|---|---|
| **Frontmatter Extraction** | `gray-matter` | `^4.0.3` | Fast, battle-tested YAML frontmatter extractor. Strips metadata and separates content body in `<1ms`. |
| **Markdown AST Engine** | `unified` | `^11.0.5` | Extensible content processing pipeline framework. |
| **Markdown Parser** | `remark-parse` | `^11.0.0` | Converts markdown string into MDAST (Markdown Abstract Syntax Tree). |
| **GFM Syntax Extension** | `remark-gfm` | `^4.0.0` | Adds support for GitHub Flavored Markdown (task checklists `- [ ]`, tables, autolinks). |
| **AST Traversal Utility** | `unist-util-visit` | `^5.0.0` | Fast tree-traversal visitor for extracting headings, checklist items, and tables. |
| **Text Extraction Utility** | `mdast-util-to-string` | `^4.0.0` | Converts AST nodes into clean, unformatted plain text. |
| **Runtime Data Validation** | `zod` | `^3.24.2` | Validates parsed AST objects into strongly-typed models with descriptive schema errors. |

### AST Extraction Pattern for GSD Documents

```typescript
import matter from 'gray-matter';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';
import { toString } from 'mdast-util-to-string';
import { z } from 'zod';

export const TaskItemSchema = z.object({
  id: z.string(),
  description: z.string(),
  completed: z.boolean(),
  lineNumber: z.number().optional(),
});

export const PhaseDocumentSchema = z.object({
  frontmatter: z.record(z.any()),
  title: z.string(),
  tasks: z.array(TaskItemSchema),
  sections: z.record(z.string()),
});

export function parseGsdPlanMarkdown(rawContent: string) {
  // 1. Separate YAML frontmatter from markdown body
  const { data: frontmatter, content } = matter(rawContent);

  // 2. Parse markdown body into AST
  const processor = unified().use(remarkParse).use(remarkGfm);
  const ast = processor.parse(content);

  const tasks: z.infer<typeof TaskItemSchema>[] = [];
  let title = '';
  let currentSection = 'root';
  const sections: Record<string, string> = {};

  visit(ast, (node) => {
    // Extract top heading as document title
    if (node.type === 'heading' && node.depth === 1 && !title) {
      title = toString(node);
    }
    // Track sections by level-2 headings
    if (node.type === 'heading' && node.depth === 2) {
      currentSection = toString(node);
    }
    // Extract task checkboxes from GFM list items
    if (node.type === 'listItem' && typeof node.checked === 'boolean') {
      tasks.push({
        id: `task-${node.position?.start.line ?? tasks.length}`,
        description: toString(node).trim(),
        completed: node.checked,
        lineNumber: node.position?.start.line,
      });
    }
  });

  return PhaseDocumentSchema.parse({
    frontmatter,
    title,
    tasks,
    sections,
  });
}
```

---

## Containerization & Multi-Stage Docker Best Practices

### Base Image Selection: Debian Slim vs Alpine
* **Decision: `node:22-bookworm-slim` (or `node:24-bookworm-slim`)**
* **Rationale:**
  1. Alpine (`musl` libc) regularly causes subtle native runtime crashes or compilation stalls when packages utilize WebGL, Canvas, or optional native optimizations.
  2. Debian Bookworm Slim includes standard `glibc` while maintaining a compact footprint (~180MB compressed).
  3. Prebuilt wheels and binaries from npm install without requiring `python3`, `make`, or `g++`.

### Non-Destructive Mount Strategy
* In `docker-compose.yml`, the host repository's `.planning/` directory MUST be mounted with the `:ro` (read-only) flag:
  ```yaml
  volumes:
    - /path/to/repo/.planning:/app/.planning:ro
  ```
* This physically prevents the container process from performing write, delete, or modify actions against the host `.planning` markdown source-of-truth.
* An isolated named Docker volume (`gsd_data`) is mounted at `/data` for the SQLite database.

### Production Multi-Stage Dockerfile

```dockerfile
# ==========================================
# STAGE 1: Prerequisite & Dependency Installer
# ==========================================
FROM node:22-bookworm-slim AS deps
WORKDIR /app

# Install npm dependencies based on lockfile
COPY package*.json ./
COPY apps/web/package*.json ./apps/web/
COPY apps/server/package*.json ./apps/server/
COPY packages/shared-types/package*.json ./packages/shared-types/

RUN npm ci

# ==========================================
# STAGE 2: Code Builder
# ==========================================
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build packages, frontend (Vite), and backend (tsc/esbuild)
ENV NODE_ENV=production
RUN npm run build

# Prune dev dependencies for clean production footprint
RUN npm prune --production

# ==========================================
# STAGE 3: Production Runtime
# ==========================================
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV DB_PATH=/data/gsd-viz.db
ENV PLANNING_DIR=/app/.planning

# Create non-root user and persistent data dir
RUN groupadd -r gsd && useradd -r -g gsd -m -d /home/gsd gsd && \
    mkdir -p /data /app/.planning && \
    chown -R gsd:gsd /data /app

# Copy built distribution artifacts & production node_modules
COPY --from=builder --chown=gsd:gsd /app/node_modules ./node_modules
COPY --from=builder --chown=gsd:gsd /app/apps/server/dist ./dist/server
COPY --from=builder --chown=gsd:gsd /app/apps/web/dist ./dist/client
COPY --from=builder --chown=gsd:gsd /app/package.json ./package.json

USER gsd
EXPOSE 3000

VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

CMD ["node", "dist/server/index.js"]
```

### Production `docker-compose.yml`

```yaml
services:
  gsd-viz:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: gsd-viz
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - HOST=0.0.0.0
      - DB_PATH=/data/gsd-viz.db
      - PLANNING_DIR=/app/.planning
    volumes:
      # Read-only mount guaranteeing source-of-truth protection
      - ./.planning:/app/.planning:ro
      # Persistent local storage for comments, annotations, and alerts
      - gsd_data:/data

volumes:
  gsd_data:
    name: gsd-viz-data
```

---

## Installation & Dependency Matrix

### 1. Workspace Root & Backend Packages (`apps/server`)

```bash
# Core Fastify & Networking
npm install fastify@^5.2.0 @fastify/websocket@^11.0.0 @fastify/cors@^10.0.0 @fastify/static@^8.0.0 ws@^8.18.0

# File Watcher
npm install chokidar@^4.0.3

# Markdown & AST Toolchain
npm install gray-matter@^4.0.3 unified@^11.0.5 remark-parse@^11.0.0 remark-gfm@^4.0.0 unist-util-visit@^5.0.0 mdast-util-to-string@^4.0.0

# Validation & SQLite Database
npm install zod@^3.24.2 drizzle-orm@^0.39.0

# Dev Dependencies (Server)
npm install -D typescript@^5.8.0 tsx@^4.19.0 drizzle-kit@^0.30.0 @types/node@^22.12.0 @types/ws@^8.5.14
```

### 2. Frontend Packages (`apps/web`)

```bash
# Core React 19 & Routing
npm install react@^19.0.0 react-dom@^19.0.0

# 2D Graph Visualizations
npm install @xyflow/react@^12.4.0 @dagrejs/dagre@^1.1.4 @antv/g6@^5.0.0 @antv/g6-extension-react@^0.1.0

# 3D Visualizations & WebGL
npm install three@^0.174.0 @react-three/fiber@^9.0.0 @react-three/drei@^10.0.0 react-force-graph-3d@^1.26.0

# Kanban & Drag-and-Drop (React 19 Native)
npm install @dnd-kit/react@^0.1.0

# UI Primitives, State & Query
npm install zustand@^5.0.3 @tanstack/react-query@^5.66.0 lucide-react@^1.16.0 clsx@^2.1.1 tailwind-merge@^3.0.0
npm install @radix-ui/react-dialog @radix-ui/react-popover @radix-ui/react-tooltip @radix-ui/react-tabs @radix-ui/react-scroll-area

# Styling & Build Engine (Vite + Tailwind v4)
npm install -D tailwindcss@^4.0.0 @tailwindcss/vite@^4.0.0 vite@^6.2.0 @vitejs/plugin-react@^4.3.4
npm install -D @types/react@^19.0.0 @types/react-dom@^19.0.0 @types/three@^0.174.0
```

---

## Alternatives Considered & Discarded

| Category | Recommended | Discarded Alternative | Rationale for Discarding |
|---|---|---|---|
| **Styling** | Tailwind CSS v4 | Tailwind CSS v3 | Tailwind v4 is 3-5x faster to build, drops cumbersome `tailwind.config.js`, and natively supports CSS variable themes required by our 5 colorways. |
| **2D Graph** | React Flow (`@xyflow/react`) + AntV G6 | Cytoscape.js | Cytoscape has weak React 19 bindings, imperative DOM manipulation, and sub-par custom HTML card styling compared to `@xyflow/react`. |
| **3D Graph** | `react-force-graph-3d` + R3F v9 | Raw Three.js Canvas | Building force physics, node-link meshes, billboard sprites, and camera raycasting from raw Three.js requires thousands of lines of boilerplate. `react-force-graph-3d` encapsulates Vasco Asturiano's battle-tested d3-force-3d engine. |
| **File Watcher** | `chokidar` v4 | Node `fs.watch(..., { recursive: true })` | Native `fs.watch` has inconsistent cross-platform recursive support on Linux and fires duplicate/incomplete write events. Chokidar provides write-finish debouncing (`awaitWriteFinish`). |
| **Database** | `node:sqlite` + Drizzle ORM | PostgreSQL / MySQL | `gsd-viz` is designed for developer-local workstations and single-container execution. External database servers require additional containers and network configuration. |
| **Markdown Parser** | `unified` + `remark-parse` | Regular Expressions | Regex parsing of nested markdown checklists, sub-headings, and tables is fragile and prone to ReDoS or state desynchronization. Unified AST produces deterministic syntax nodes. |
| **DND Engine** | `@dnd-kit/react` | `@dnd-kit/core` / `react-beautiful-dnd` | `react-beautiful-dnd` is abandoned. `@dnd-kit/core` throws peer-dependency blocks on React 19. The new `@dnd-kit/react` is the direct React 19 rewrite. |

---

## Verified Ecosystem Sources & References

1. **React Flow / xyflow:** React 19 and Tailwind v4 support validated via official [React Flow documentation](https://reactflow.dev) and npm `@xyflow/react` v12.
2. **React Three Fiber:** React 19 migration details and factory `extend` changes verified in [R3F v9 Migration Guide](https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide).
3. **Chokidar v4:** Glob removal and dropping of `fsevents` verified via [Chokidar v4 Release Notes & Migration Documentation](https://github.com/paulmillr/chokidar).
4. **Fastify v5 & WebSockets:** Type-safe plugin registration verified via [Fastify v5 Ecosystem Docs](https://fastify.dev).
5. **Node.js Native SQLite:** `node:sqlite` API behavior and Drizzle ORM driver support validated via [Node.js Documentation](https://nodejs.org) and [Drizzle ORM node-sqlite docs](https://orm.drizzle.team).
6. **dnd-kit React 19 Rewrite:** Migration path from `@dnd-kit/core` to `@dnd-kit/react` verified via [dndkit.com guides](https://dndkit.com/react/guides/migration).
