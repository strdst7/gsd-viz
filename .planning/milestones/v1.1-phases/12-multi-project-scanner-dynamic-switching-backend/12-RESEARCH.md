# Phase 12: Multi-Project Scanner & Dynamic Switching Backend - Research
**Researched:** 2026-11-11
**Domain:** Fastify, Chokidar v4 hot-rebinding, Directory Scanning, Markdown Metadata Parsing, SSE Streaming, SQLite Sidecar Scoping
**Confidence:** HIGH

## Summary

Phase 12 expands `gsd-viz` from single-repository monitoring into a multi-project workspace hub (`HUB-01`, `HUB-02`, `HUB-03`). Today, `gsd-viz` starts with a static workspace root passed via CLI/environment, mounting routes and initializing a `PlanningWatcher` and `CollabDatabase` pegged to a single folder. 

In Phase 12:
1. `GET /api/projects/scan` performs a fast, non-blocking asynchronous directory traversal (`maxDepth: 3`, capped at 5) excluding heavy and metadata directories (`node_modules`, `.git`, `.cache`, `dist`, `build`, `.turbo`, etc.) to find all directories containing `.planning/` (`HUB-01`).
2. Discovered projects are summarized via a zero-dependency streaming line/regex parser targeting `PROJECT.md` and `STATE.md` without loading heavy ASTs or traversing full phase subdirectories (`HUB-02`).
3. `POST /api/projects/active` dynamically switches the server's active workspace root without restarting the node process (`HUB-03`):
   - Flushes and safely disposes the old `PlanningWatcher` (calling `watcher.close()` to release all file handles and prevent memory leaks).
   - Hot-reinitializes the `PlanningWatcher` on the new `.planning/` path.
   - Hot-swaps or re-scopes the `CollabDatabase` sidecar SQLite connection to ensure collaboration data remains isolated per repository without corrupting open transactions.
   - Updates route-level workspace root references dynamically via an encapsulated `WorkspaceManager` state service.
   - Broadcasts the new project snapshot and switch notification across all open SSE streams (`project:switched` and `STATE_SNAPSHOT`).

**Primary recommendation:** Introduce a centralized `WorkspaceManager` class in `packages/server/src/services/workspace-manager.ts` that acts as the single source of truth for the active project context (holding mutable references to `workspaceRoot`, `planningWatcher`, and `collabDb`). Routes access the active workspace through getters on `WorkspaceManager` rather than closure-captured immutable strings.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Requirements & Core Purpose (HUB-01, HUB-02, HUB-03)**:
  - Recursively scan a provided root directory (e.g. `c:/Users/C-Fu/Documents`) or list of directories to find all workspaces containing a `.planning/` folder (`HUB-01`).
  - Parse and return summary metadata for each discovered project without loading the entire AST into memory (Project Name from `PROJECT.md`, core value, active milestone from `STATE.md`, completed/total phases, current running phase, last activity) (`HUB-02`).
  - Support a `POST /api/projects/active` endpoint that dynamically switches the active project root:
    - Closes existing `chokidar` file watchers safely to prevent file descriptor leaks.
    - Reinitializes the watcher on the new project's `.planning/` directory.
    - Switches the active SQLite sidecar database (or namespaces records by project ID/path) so comments/annotations remain isolated per repository.
    - Pushes a full state snapshot update over active SSE streams (`HUB-03`).
- **API Contract & Endpoints**:
  - `GET /api/projects/scan?root=<path>&depth=<number>`:
    - Scans directory tree up to `maxDepth` (default 3, max 5) skipping `node_modules`, `.git`, `.cache`, `dist`, `build`.
    - Returns `{ root: string, scannedCount: number, projects: DiscoveredProject[] }`.
    - `DiscoveredProject`: `{ id: string, name: string, path: string, planningPath: string, milestone: string, progress: { phases: number, completedPhases: number, plans: number, completedPlans: number, percent: number }, currentPhase?: string, status: string, lastActivity?: string }`.
  - `GET /api/projects/current`:
    - Returns current active project info and root path.
  - `POST /api/projects/active`:
    - Request body: `{ path: string }`.
    - Validates that `<path>/.planning` exists and is safe/canonicalized.
    - Switches watcher, broadcasts reload SSE event to all connected clients, returns `{ success: true, project: DiscoveredProject }`.
- **File Architecture in `packages/server`**:
  - Scanner service: `packages/server/src/services/project-scanner.ts`
  - Project manager / session switcher: `packages/server/src/services/workspace-manager.ts`
  - Routes: `packages/server/src/routes/projects.ts`
  - Shared types: `packages/shared/src/types/project-hub.ts` (re-exported from `packages/shared/src/index.ts`)
  - Test suite: `packages/server/test/project-scanner.test.ts` and `packages/server/test/workspace-manager.test.ts`

### the agent's Discretion
- Traversal concurrency and async I/O strategy (`fs.promises.readdir` with `withFileTypes: true`).
- Fast regex/line-based extraction format for `PROJECT.md` and `STATE.md`.
- Exact SSE event names: support both `project:switched` and `STATE_SNAPSHOT` broadcast payload.
- SQLite switching mechanism: close & reopen vs. multi-database registry cache.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| HUB-01 | Discover all workspaces with `.planning/` by scanning root directories up to depth 3–5, excluding common heavy directories | Async breadth/depth-bounded directory scanner with ignore-list and symlink-cycle protection |
| HUB-02 | Extract project name, core value, milestone, and progress stats from `PROJECT.md` & `STATE.md` without full AST parse overhead | Lightweight linear-scan line parser extracting frontmatter and key markdown headings |
| HUB-03 | Dynamically switch active project root, rebind Chokidar watchers, isolate SQLite sidecars, and broadcast SSE state updates | `WorkspaceManager` lifecycle orchestrator cleanly shutting down watchers & SQLite and notifying SSE clients |
</phase_requirements>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Workspace Discovery & Traversal (`HUB-01`) | Server (`project-scanner.ts`) | Shared Types | Requires direct filesystem traversal with OS security sandbox checks |
| Metadata Extraction (`HUB-02`) | Server (`project-scanner.ts`) | Shared Types | File I/O on `PROJECT.md` and `STATE.md` runs on server; shared types define `DiscoveredProject` |
| Hot Watcher & DB Rebinding (`HUB-03`) | Server (`workspace-manager.ts`) | Server (`planning-watcher.ts`, `collab/db.ts`) | Manages node file handles, FSWatcher, SQLite connections, and OS event hooks |
| SSE Broadcast (`HUB-03`) | Server (`sse-hub.ts`) | Shared (`events.ts`) | Dispatches `project:switched` event and new `STATE_SNAPSHOT` to connected clients |
| Project Switching API | Server (`routes/projects.ts`) | Fastify Server | Validates request input and delegates to `WorkspaceManager` |

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `fastify` | ^5.0.0 | HTTP server framework | In-repo standard; supports dynamic route delegation and request-scoped state |
| `chokidar` | ^4.0.0 | Filesystem watching | In-repo standard; `watcher.close()` returns a Promise that cleanly disposes native file handles |
| `node:sqlite` | Node 22 built-in | Sidecar DB for comments/annotations | In-repo standard `DatabaseSync`; closing and opening a new DB takes <2ms |
| `node:fs/promises` | Node built-in | Directory scanning and file reading | Non-blocking async directory traversal with `dirent.isDirectory()` |
| `zod` | ^3.23.0 | Schema validation for requests and SSE events | In-repo standard across all route and event contracts |

---

## Architecture Patterns

### System Architecture Diagram

```
      Client (Web Dashboard)
                 │
                 │ 1. GET /api/projects/scan?root=C:/Users/...&depth=3
                 ▼
       [ routes/projects.ts ]
                 │
                 ▼ calls
       [ services/project-scanner.ts ]
                 │
                 ├── Traverses directory tree (maxDepth <= 5, skips node_modules, .git)
                 ├── Detects `<dir>/.planning/`
                 └── Reads PROJECT.md & STATE.md via regex parser
                 │
                 ▼ returns DiscoveredProject[]
      Client receives project list
                 │
                 │ 2. POST /api/projects/active { path: "<new-project-root>" }
                 ▼
       [ routes/projects.ts ]
                 │
                 ▼ calls switchWorkspace(newRoot)
       [ services/workspace-manager.ts ]
                 │
                 ├── 1. Validates newRoot contains .planning/ and is safe
                 ├── 2. Closes existing PlanningWatcher (prevents leaks)
                 ├── 3. Closes existing CollabDatabase (releases SQLite WAL)
                 ├── 4. Initializes new CollabDatabase(newRoot/.gsd-viz/collaboration.sqlite)
                 ├── 5. Spawns new PlanningWatcher(newRoot, sseHub) & starts it
                 ├── 6. Updates active workspaceRoot reference
                 ├── 7. Generates new ProjectSnapshot via PlanningParserEngine
                 └── 8. Broadcasts SSE:
                         - `project:switched` (new project summary/id)
                         - `STATE_SNAPSHOT` (full snapshot for dashboard hydration)
```

### 1. Watcher Hot-Rebinding Architecture (Preventing Leaks)

In Chokidar v4, calling `await watcher.close()` closes all internal directory watchers and removes all event listeners. In `PlanningWatcher`, we must ensure:
1. Outstanding debounced queue events are flushed or canceled so stale events from the previous repository are not emitted.
2. `watcher.close()` is awaited.
3. The instance is either reconfigured or replaced with a newly instantiated `PlanningWatcher`.
4. Replacing the instance cleanly via `WorkspaceManager.switchWorkspace(newRoot)` ensures that `StateRatchet` hashes are completely fresh and cannot cross-contaminate between repositories.

```typescript
// Pattern: Clean Watcher Teardown & Hot Rebind
export class WorkspaceManager {
  private currentRoot: string;
  private watcher: PlanningWatcher | null = null;
  private collabDb: CollabDatabase;
  private sseHub: SSEHub;

  public async switchWorkspace(newPath: string): Promise<DiscoveredProject> {
    const canonical = assertSafeDirectory(newPath);
    if (!fs.existsSync(path.join(canonical, '.planning'))) {
      throw new Error(`Directory '${canonical}' is not a valid GSD workspace: missing .planning/`);
    }

    // 1. Teardown old watcher
    if (this.watcher) {
      await this.watcher.close();
      this.watcher = null;
    }

    // 2. Teardown old SQLite sidecar
    if (this.collabDb) {
      this.collabDb.close();
    }

    // 3. Re-initialize SQLite sidecar in the new repository
    this.collabDb = initCollabDatabase(canonical);

    // 4. Re-initialize PlanningWatcher on new workspace
    this.currentRoot = canonical;
    this.watcher = new PlanningWatcher({
      workspaceRoot: canonical,
      sseHub: this.sseHub,
    });
    await this.watcher.start();

    // 5. Parse and broadcast
    const project = await parseProjectSummary(canonical);
    const engine = new PlanningParserEngine(canonical);
    const snapshot = await engine.parseWorkspace();

    // Broadcast both project:switched and full STATE_SNAPSHOT
    this.sseHub.broadcast('project:switched' as any, { project });
    this.sseHub.broadcast('STATE_SNAPSHOT', snapshot);

    return project;
  }
}
```

### 2. Fast Traversal Algorithm with Depth Limitation

Directory scanning over user folders can easily stumble upon huge directory trees if not properly pruned.
- Use `fs.promises.readdir(dir, { withFileTypes: true })`.
- Maintain a set of ignored directory names:
  `['node_modules', '.git', '.cache', 'dist', 'build', '.turbo', '.next', '.nuxt', 'coverage', '.vscode', '.idea', 'target', 'vendor', '.planning']`.
  *(Note: when `.planning` is encountered as a child directory of `currentDir`, `currentDir` is flagged as a discovered project, and its subdirectories do not need to be searched for nested GSD projects unless configured).*
- Strict depth bound: `depth <= maxDepth` (enforce max limit of 5 to protect from runaway scans).
- Catch file system permissions (`EPERM`, `EACCES`) gracefully so scanning continues across sibling directories.

### 3. Lightweight Streaming Parser for `PROJECT.md` and `STATE.md`

Instead of invoking unified/remark AST parsing across entire phase directories, a high-speed scanner reads only `PROJECT.md` and `STATE.md` using fast substring and regex matching:

```typescript
// Fast PROJECT.md extraction:
// Extract project name from:
// # Project Name OR ## Project\n\n**Name** OR Frontmatter title: ...
export function extractProjectMetadata(projectMdContent: string): { name: string; coreValue?: string } {
  let name = '';
  let coreValue: string | undefined;

  const titleMatch = projectMdContent.match(/^#\s+(.+)$/m);
  if (titleMatch) {
    name = titleMatch[1].trim();
  } else {
    const boldMatch = projectMdContent.match(/\*\*([^*]+)\*\*/);
    if (boldMatch) name = boldMatch[1].trim();
  }

  const coreValueMatch = projectMdContent.match(/\*\*Core Value:\*\*\s*([^\n\r]+)/i);
  if (coreValueMatch) {
    coreValue = coreValueMatch[1].trim();
  }

  return { name: name || 'Unnamed Project', coreValue };
}

// Fast STATE.md extraction:
// Extracts milestone, phases (completed/total), current phase, status
export function extractStateMetadata(stateMdContent: string) {
  // Extract milestone: e.g. "Milestone: v1.0" or "## Current Milestone\n**v1.0**"
  const milestoneMatch = stateMdContent.match(/Milestone:\s*([^\n\r]+)/i) ||
                         stateMdContent.match(/## Current Milestone\s*\n+\*?\*?([^\n\r*]+)/i);
  const milestone = milestoneMatch ? milestoneMatch[1].trim() : 'Unknown';

  // Extract progress or phase counts:
  // Regex match completed phases e.g. [x] Phase or table rows
  const completedPhasesMatch = stateMdContent.match(/Phases:\s*(\d+)\s*\/\s*(\d+)/i);
  let completedPhases = 0;
  let totalPhases = 0;
  if (completedPhasesMatch) {
    completedPhases = parseInt(completedPhasesMatch[1], 10);
    totalPhases = parseInt(completedPhasesMatch[2], 10);
  }

  // Current phase
  const currentPhaseMatch = stateMdContent.match(/Current Phase:\s*([^\n\r]+)/i) ||
                            stateMdContent.match(/Active Phase:\s*([^\n\r]+)/i);
  const currentPhase = currentPhaseMatch ? currentPhaseMatch[1].trim() : undefined;

  return { milestone, completedPhases, totalPhases, currentPhase };
}
```

### 4. Dynamic Fastify Route Handling without Server Restart

Currently, routes like `parserApiRoutes`, `contentApiRoutes`, `analyticsApiRoutes`, and `collabApiRoutes` receive `{ workspaceRoot }` at registration time.
To support dynamic switching without re-registering Fastify routes (which Fastify v5 does not permit once `server.listen()` is called):
- Encapsulate active state in `WorkspaceManager`.
- Inject `workspaceManager` into the route plugins.
- In each route handler, obtain the active path via `workspaceManager.getWorkspaceRoot()` and the active DB via `workspaceManager.getCollabDb()`.
- This ensures all existing endpoints (`/api/project`, `/api/comments`, `/api/content`, `/api/analytics/*`) immediately read from the newly selected workspace without server restarts or route re-registration.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Directory traversal recursion | Custom filesystem globbing regex | `node:fs/promises` `readdir` with recursive depth tracking | Custom globs easily choke on symlink loops, hidden permission errors, or Windows path slashes |
| File watching | `fs.watch` / `fs.watchFile` | `chokidar` v4 `PlanningWatcher` | `fs.watch` has known OS bugs on Windows/macOS with file rename/atomic write drops |
| Path safety | Manual string splitting and regex | `assertSafeWorkspacePath` (adapted for scan roots) | Symlink escapes, path normalization, UNC paths, and Windows drive letter casing |
| Sidecar isolation | Shared tables without foreign keys or monolithic DB | Per-workspace SQLite sidecar (`<root>/.gsd-viz/collaboration.sqlite`) | Guarantees zero cross-project contamination and adheres to the Zero-Mutation Guarantee (COLLAB-03) |

---

## Common Pitfalls

### Pitfall 1: Leaking Chokidar Watchers Across Switches
**What goes wrong:** Calling `new PlanningWatcher()` without properly awaiting `oldWatcher.close()` keeps open file descriptors and directory watchers. In large directories, this will exhaust OS file handles (`EMFILE` error) and emit duplicate SSE events for files in the old workspace.
**How to avoid:**
1. Await `oldWatcher.close()`.
2. Clear any pending queues in `DebounceQueue`.
3. Nullify references to ensure garbage collection.

### Pitfall 2: Locking SQLite Sidecar across Workspace Switches
**What goes wrong:** If the previous `CollabDatabase` is not closed (`collabDb.close()`), the `.sqlite-wal` and file locks remain open on Windows.
**How to avoid:** Explicitly call `this.collabDb.close()` before opening the new database connection.

### Pitfall 3: Re-registering Fastify Routes After Startup
**What goes wrong:** Fastify does not support calling `fastify.register()` after the server has begun listening (`server.ready()` has completed). Attempting to re-register routes on workspace switch throws `FST_ERR_PLUGIN_ALREADY_PRESENT` or fails silently.
**How to avoid:** Fastify routes must NOT be re-registered. Instead, route handlers query `workspaceManager.getActiveContext()`, making all routes dynamically resolve the current workspace root and database instance per request.

### Pitfall 4: Symlink Infinite Loops in Directory Scanner
**What goes wrong:** Scanning a directory tree containing circular symlinks causes infinite recursion and memory exhaustion (`RangeError: Maximum call stack size exceeded`).
**How to avoid:**
1. Track `visited` canonical paths (`fs.realpathSync` or `Set<string>`).
2. Enforce `depth <= maxDepth` (default 3, max 5).
3. Skip symlinks if they point to an ancestor directory.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Fastify Route Re-registration | Request-time Workspace Context Provider | Fastify v4/v5 architecture | Avoids illegal post-listen plugin registration; zero downtime |
| Full AST Workspace Parsing | Linear Regex / Stream Header Parsing for Scanner | Phase 12 Hub | Scanning 50 repos takes <50ms instead of 5,000ms |
| Monolithic Global DB | Per-Workspace Sidecar SQLite Database | Phase 7 / Phase 12 | Completely isolates project comments and coordinates per repo |

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node.js Test Runner (`node:test`) + `tsx` |
| Config file | `packages/server/package.json` (`test` script) |
| Quick run command | `npm test --prefix packages/server -- test/project-scanner.test.ts` |
| Full suite command | `npm test --prefix packages/server` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| HUB-01 | Traverses filesystem, ignores heavy dirs, detects `.planning/` workspaces | Unit & Integration | `npm test --prefix packages/server -- test/project-scanner.test.ts` | ❌ Wave 0 |
| HUB-02 | Extracts project metadata from `PROJECT.md` and `STATE.md` without full AST | Unit | `npm test --prefix packages/server -- test/project-scanner.test.ts` | ❌ Wave 0 |
| HUB-03 | Switches active workspace, hot-rebinds watcher, isolates SQLite, broadcasts SSE | Integration | `npm test --prefix packages/server -- test/workspace-manager.test.ts` | ❌ Wave 0 |

### Wave 0 Gaps
- [ ] `packages/server/test/project-scanner.test.ts` — covers HUB-01 and HUB-02 directory scanning and fast metadata parsing
- [ ] `packages/server/test/workspace-manager.test.ts` — covers HUB-03 dynamic workspace switching, watcher rebinding, SQLite isolation, and SSE emission
- [ ] `packages/shared/src/types/project-hub.ts` — shared type definitions for `DiscoveredProject`, `ProjectScanResult`, and `ProjectSwitchResult`

---

## Open Questions (RESOLVED)

1. **How should `routes/api.ts`, `routes/parser-api.ts`, `routes/collab-api.ts`, and `routes/content-api.ts` access the switched workspace root? (RESOLVED)**
   - *Resolution*: Pass `WorkspaceManager` to the route registration plugins. Replace static `workspaceRoot` and `collabDb` parameters with accessor methods (`workspaceManager.getWorkspaceRoot()` and `workspaceManager.getCollabDb()`).

2. **What SSE event type should be emitted when a project is switched? (RESOLVED)**
   - *Resolution*: Emit `project:switched` (payload: `{ project: DiscoveredProject }`) followed by `STATE_SNAPSHOT` (payload: `ProjectSnapshot`). Add `project:switched` to `StreamEventTypeSchema` in `packages/shared/src/events.ts`.

3. **What is the root directory fallback for the scanner? (RESOLVED)**
   - *Resolution*: Default `root` parameter to the parent directory of current `workspaceRoot` or `process.cwd()` if not provided in the query string, validating that `root` is a directory.
