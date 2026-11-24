# Phase 12: Multi-Project Scanner & Dynamic Switching Backend — Context

## Implementation Decisions

### 1. Requirements & Core Purpose (HUB-01, HUB-02, HUB-03)
- `gsd-viz` currently monitors a single `.planning/` directory configured on startup (e.g., via `GSD_PLANNING_DIR` / `GSD_PROJECT_DIR`).
- Phase 12 enables Fastify to:
  1. Recursively scan a provided root directory (e.g. `c:/Users/C-Fu/Documents`) or list of directories to find all workspaces containing a `.planning/` folder (`HUB-01`).
  2. Parse and return summary metadata for each discovered project without loading the entire AST into memory (Project Name from `PROJECT.md`, core value, active milestone from `STATE.md`, completed/total phases, current running phase, last activity) (`HUB-02`).
  3. Support a `POST /api/projects/active` endpoint that dynamically switches the active project root:
     - Closes existing `chokidar` file watchers safely to prevent file descriptor leaks.
     - Reinitializes the watcher on the new project's `.planning/` directory.
     - Switches the active SQLite sidecar database (or namespaces records by project ID/path) so comments/annotations remain isolated per repository.
     - Pushes a full state snapshot update over active SSE streams (`HUB-03`).

### 2. API Contract & Endpoints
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

### 3. File Architecture in `packages/server`
- Scanner service: `packages/server/src/services/project-scanner.ts`
- Project manager / session switcher: `packages/server/src/services/workspace-manager.ts`
- Routes: `packages/server/src/routes/projects.ts`
- Shared types: `packages/shared/src/types/project-hub.ts`
- Test suite: `packages/server/test/project-scanner.test.ts`
