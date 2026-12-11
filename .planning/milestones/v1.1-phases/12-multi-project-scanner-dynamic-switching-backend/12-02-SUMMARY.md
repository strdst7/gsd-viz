---
phase: 12-multi-project-scanner-dynamic-switching-backend
plan: 02
subsystem: server-hub
tags:
  - fastify
  - workspace-manager
  - chokidar
  - dynamic-switching
  - sse
  - sqlite-isolation
requires:
  - 12-01
provides:
  - dynamic-workspace-switching
  - project-routes
  - watcher-hot-rebinding
  - sidecar-db-isolation
affects:
  - server
  - web
tech-stack:
  added: []
  patterns:
    - request-scoped workspace manager context
    - clean watcher disposal before hot-rebind
    - sidecar SQLite database re-scoping per repository
key-files:
  created:
    - packages/server/src/services/workspace-manager.ts
    - packages/server/src/routes/projects.ts
    - packages/server/test/workspace-switching.test.ts
  modified:
    - packages/shared/src/events.ts
    - packages/server/src/routes/api.ts
    - packages/server/src/routes/parser-api.ts
    - packages/server/src/routes/collab-api.ts
    - packages/server/src/routes/content-api.ts
    - packages/server/src/routes/analytics-api.ts
    - packages/server/src/server.ts
decisions:
  - Encapsulate active repository context in WorkspaceManager so Fastify route handlers dynamically resolve workspaceRoot and collabDb per request without server restart.
  - Broadcast project:switched followed by full STATE_SNAPSHOT across active SSE clients upon switching to immediately rehydrate client dashboards.
metrics:
  duration: 8m 32s
  completed: 2026-11-11
status: complete
actuals:
  tokens: 42000
  tasks: 3
  commits: 3
  plan_head_before: d10020584b4dcf01e92d62d0aa5c5be32b55f1f0
  plan_head_after: 3e693361df40004e0e6498be2bcce13bca8777e5
---

# Phase 12 Plan 02: Dynamic Workspace Switching & Fastify Routes Summary

Implement `WorkspaceManager` lifecycle service for leak-free file watcher hot-rebinding, per-repository sidecar SQLite isolation, Fastify dynamic project switching routes, and SSE notification broadcast (HUB-03).

## Key Achievements

1. **`WorkspaceManager` Lifecycle Service (`packages/server/src/services/workspace-manager.ts`)**:
   - Maintains active repository state (`workspaceRoot`, `planningWatcher`, `collabDb`, `currentProject`).
   - `switchWorkspace(newPath)`:
     - Canonicalizes and validates the target directory exists and contains a valid `.planning/` directory.
     - Awaits `oldWatcher.close()` to release all native file handles and clear debounce queues without leaks.
     - Safely closes old SQLite sidecar connection (`collabDb.close()`) to unlock WAL files.
     - Initializes a new `CollabDatabase` scoped to `<newPath>/.gsd-viz/collaboration.sqlite`.
     - Spawns and starts a new `PlanningWatcher` on the new `.planning/` directory.
     - Extracts project metadata and parses a fresh `ProjectSnapshot`.
     - Broadcasts `project:switched` and `STATE_SNAPSHOT` events over `SSEHub` to rehydrate connected clients.
   - Provides sequential locking to prevent race conditions during rapid workspace switches.

2. **Shared SSE Event Schema (`packages/shared/src/events.ts`)**:
   - Added `project:switched` to `StreamEventTypeSchema` with payload schema `{ project: DiscoveredProjectSchema }`.

3. **Dynamic Fastify Routes (`packages/server/src/routes/projects.ts` & friends)**:
   - `GET /api/projects/scan?root=<path>&depth=<number>`: Scans directory trees up to depth 5 using `scanWorkspaceRoots`.
   - `GET /api/projects/current`: Returns the active project's metadata or minimal path descriptor.
   - `POST /api/projects/active`: Validates `{ path: string }` and calls `workspaceManager.switchWorkspace`, returning `{ success: true, project: DiscoveredProject }`.
   - Refactored `routes/api.ts`, `routes/parser-api.ts`, `routes/content-api.ts`, `routes/analytics-api.ts`, and `routes/collab-api.ts` to accept `workspaceManager` and resolve workspace paths and databases dynamically on every request.

4. **Integration Test Suite (`packages/server/test/workspace-switching.test.ts`)**:
   - 6 automated integration tests validating:
     - `GET /api/projects/current` initial state.
     - `GET /api/projects/scan` project enumeration across multiple workspaces.
     - Rejection of invalid, non-existent, and non-planning directories with HTTP 400.
     - Full switching cycle with `POST /api/projects/active`, verifying `project:switched` and `STATE_SNAPSHOT` SSE broadcasts.
     - Independent SQLite sidecars verifying comments in one workspace do not leak into another.
     - Consecutive rapid switching cycles with zero file handle or watcher errors.

## Verification

- Automated test run: `node --import tsx --test packages/server/test/workspace-switching.test.ts` passed (6/6).
- Full server test suite: `npm --prefix packages/server test` passed (110/110 tests across 27 suites).
- Monorepo build: `npm run build` completed successfully across all workspaces (`shared`, `server`, `web`).

## Self-Check: PASSED

- FOUND: `packages/server/src/services/workspace-manager.ts`
- FOUND: `packages/server/src/routes/projects.ts`
- FOUND: `packages/server/test/workspace-switching.test.ts`
- FOUND: `156f2ca` (Task 1 commit)
- FOUND: `05d9a70` (Task 2 commit)
- FOUND: `3e69336` (Task 3 commit)
