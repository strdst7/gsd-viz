---
phase: 12-multi-project-scanner-dynamic-switching-backend
verified: 2026-11-10T19:00:00Z
status: passed
score: 9/9 must-haves verified
covered_files:
  - packages/shared/src/types/project-hub.ts
  - packages/shared/src/types.ts
  - packages/shared/src/index.ts
  - packages/shared/src/events.ts
  - packages/server/src/services/project-scanner.ts
  - packages/server/src/services/workspace-manager.ts
  - packages/server/src/routes/projects.ts
  - packages/server/src/routes/api.ts
  - packages/server/src/routes/parser-api.ts
  - packages/server/src/routes/collab-api.ts
  - packages/server/src/routes/content-api.ts
  - packages/server/src/routes/analytics-api.ts
  - packages/server/src/server.ts
  - packages/server/test/project-scanner.test.ts
  - packages/server/test/workspace-switching.test.ts
covered_digest: "v4:sha256:ba1cb575e1bfc3d90b8e0d0a429ca2eeb713cac175be4d18f7992a8baebb5315"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 12: Multi-Project Scanner & Dynamic Switching Backend Verification Report

**Phase Goal:** Equip the Fastify server with recursive workspace scanning to discover `.planning/` repositories and dynamic active-project switching without restarts.  
**Verified:** 2026-11-10T19:00:00Z  
**Status:** passed  
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Recursive directory scanner traverses up to depth 3–5 and ignores heavy/system folders (`node_modules`, `.git`, `.cache`, `dist`, `build`, `.turbo`, `.next`, etc.) | ✓ VERIFIED | Verified in `project-scanner.ts` with `IGNORED_DIRECTORIES` Set and `maxDepth` bounded to `[1, 5]`. Validated by unit tests in `project-scanner.test.ts`. |
| 2 | Workspaces containing `.planning/` directory are detected and returned with canonical paths | ✓ VERIFIED | `scanWorkspaceRoots` detects `.planning/` directory in child folders, stops deeper recursion inside discovered project roots, and returns normalized canonical paths and stable IDs. |
| 3 | Project metadata (name, core value, milestone, phases, current phase, status, and progress metrics) is extracted from `PROJECT.md` and `STATE.md` using fast regex/streaming parsing without AST overhead | ✓ VERIFIED | `extractProjectSummary` in `project-scanner.ts` reads frontmatter and body lines via regular expressions and fallbacks, returning fully populated `DiscoveredProject` structures. |
| 4 | Automated unit and integration tests verify recursive directory scanning and metadata extraction | ✓ VERIFIED | `packages/server/test/project-scanner.test.ts` executes 9 test cases covering depth limits, ignored directories, symlink loop avoidance, and metadata extraction. |
| 5 | WorkspaceManager encapsulates active workspace state (`workspaceRoot`, `planningWatcher`, `collabDb`) and provides clean async `switchWorkspace` | ✓ VERIFIED | `WorkspaceManager` class in `workspace-manager.ts` manages active context and provides `switchWorkspace` with sequential switch locking to prevent concurrency races. |
| 6 | Switching workspaces closes existing Chokidar file watchers and SQLite sidecar connections to prevent file descriptor and WAL lock leaks | ✓ VERIFIED | `switchWorkspace` explicitly awaits `this.planningWatcher.close()` and invokes `this.collabDb.close()` before instantiating new sidecar and watcher instances. |
| 7 | Switching workspaces reinitializes file watcher and SQLite sidecar on target repository and broadcasts `project:switched` and `STATE_SNAPSHOT` over SSE | ✓ VERIFIED | Re-spawns `PlanningWatcher` and `initCollabDatabase` on target root; triggers `this.sseHub.broadcast('project:switched', ...)` and `this.sseHub.broadcast('STATE_SNAPSHOT', ...)`. |
| 8 | Fastify routes resolve the active workspace dynamically per request without server restarts | ✓ VERIFIED | Routes in `api.ts`, `parser-api.ts`, `collab-api.ts`, `content-api.ts`, and `analytics-api.ts` access root and database via `workspaceManager.getWorkspaceRoot()` and `workspaceManager.getCollabDb()`. |
| 9 | Endpoints `GET /api/projects/scan`, `GET /api/projects/current`, and `POST /api/projects/active` operate reliably and pass automated integration testing | ✓ VERIFIED | Tested via `packages/server/test/workspace-switching.test.ts` across 6 test suites using Fastify injection; verified 200/400 responses, DB isolation, and rapid repeated switching. |

**Score:** 9/9 truths verified (0 present, behavior-unverified)

---

## Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/shared/src/types/project-hub.ts` | Zod schemas and TypeScript types for `DiscoveredProject`, `ProjectScanResult`, `ProjectSwitchResult` | ✓ VERIFIED | Fully declared with Zod schemas and inferred types; exported from package root. |
| `packages/shared/src/events.ts` | `project:switched` SSE stream event type and schema | ✓ VERIFIED | `StreamEventTypeSchema` includes `'project:switched'` with `ProjectSwitchedEventPayloadSchema`. |
| `packages/server/src/services/project-scanner.ts` | Directory traversal, depth limiting, exclusion list, and regex metadata parsing | ✓ VERIFIED | 294 lines; exports `scanWorkspaceRoots`, `extractProjectSummary`, and `IGNORED_DIRECTORIES`. |
| `packages/server/src/services/workspace-manager.ts` | Lifecycle management for dynamic workspace hot-rebinding | ✓ VERIFIED | 215 lines; exports `WorkspaceManager` class with watcher/SQLite lifecycle and SSE broadcast. |
| `packages/server/src/routes/projects.ts` | Fastify route plugin for project discovery and switching endpoints | ✓ VERIFIED | 108 lines; registers `GET /api/projects/scan`, `GET /api/projects/current`, and `POST /api/projects/active`. |
| `packages/server/src/server.ts` | Server instantiation and route registration with `WorkspaceManager` | ✓ VERIFIED | Wires `WorkspaceManager` and registers `projectsRoutes` along with adapted existing route plugins. |
| `packages/server/test/project-scanner.test.ts` | Unit tests for scanner and metadata extraction | ✓ VERIFIED | All 9 tests passing cleanly. |
| `packages/server/test/workspace-switching.test.ts` | Integration tests for dynamic switching and Fastify endpoints | ✓ VERIFIED | All 6 tests passing cleanly. |

---

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `packages/server/src/services/project-scanner.ts` | `@gsd-viz/shared` | `import type { DiscoveredProject, ProjectScanResult }` | ✓ WIRED | Imports types and uses them for returned results. |
| `packages/server/src/routes/projects.ts` | `packages/server/src/services/workspace-manager.ts` | `options.workspaceManager.switchWorkspace(...)` | ✓ WIRED | Invoked inside POST `/api/projects/active` handler. |
| `packages/server/src/routes/projects.ts` | `packages/server/src/services/project-scanner.ts` | `scanWorkspaceRoots(...)` | ✓ WIRED | Invoked inside GET `/api/projects/scan` handler. |
| `packages/server/src/server.ts` | `packages/server/src/routes/projects.ts` | `server.register(projectsRoutes, { workspaceManager })` | ✓ WIRED | Registered and wired with active `WorkspaceManager`. |
| `packages/server/src/services/workspace-manager.ts` | `packages/server/src/watcher/planning-watcher.ts` | `new PlanningWatcher(...)` and `planningWatcher.close()` | ✓ WIRED | Properly closes old watcher and re-spawns on switch. |
| `packages/server/src/services/workspace-manager.ts` | `packages/server/src/collab/index.ts` | `initCollabDatabase(...)` and `collabDb.close()` | ✓ WIRED | Releases SQLite WAL file handle and initializes sidecar in target directory. |
| `packages/server/src/services/workspace-manager.ts` | `packages/server/src/streaming/sse-hub.ts` | `sseHub.broadcast(...)` | ✓ WIRED | Broadcasts `project:switched` and `STATE_SNAPSHOT` on workspace switch. |

---

## Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `project-scanner.ts` | `ProjectScanResult` | Filesystem traversal via `node:fs/promises` (`readdir`, `stat`, `realpath`) and file reads of `PROJECT.md`/`STATE.md` | Yes | ✓ FLOWING |
| `workspace-manager.ts` | `DiscoveredProject` | `extractProjectSummary` and `PlanningParserEngine.parseWorkspace` | Yes | ✓ FLOWING |
| `routes/projects.ts` | API JSON responses | `scanWorkspaceRoots`, `workspaceManager.getDiscoveredProject()`, `workspaceManager.switchWorkspace()` | Yes | ✓ FLOWING |

---

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Targeted Unit & Integration Tests (15 tests) | `node --import tsx --test packages/server/test/project-scanner.test.ts packages/server/test/workspace-switching.test.ts` | 15 passing, 0 failing (duration 2.0s) | ✓ PASS |
| Full Server Package Test Suite (110 tests) | `npm --prefix packages/server test` | 110 passing, 0 failing (duration 5.9s) | ✓ PASS |
| Monorepo TypeScript Compilation | `npm --prefix packages/shared run build && npm --prefix packages/server run build` | Exited with code 0, clean build | ✓ PASS |

---

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| **HUB-01** | 12-01-PLAN.md | Backend API endpoint allows scanning a specified root directory or configured path list to recursively discover all valid `.planning/` directories | ✓ SATISFIED | Implemented via `scanWorkspaceRoots` and `GET /api/projects/scan`. |
| **HUB-02** | 12-01-PLAN.md | Backend extracts summary metadata for each discovered project (Project Name, core value, active milestone, phase count, current running phase, last activity) | ✓ SATISFIED | Implemented via `extractProjectSummary` reading `PROJECT.md` and `STATE.md`. |
| **HUB-03** | 12-02-PLAN.md | Backend provides dynamic active project switching endpoint that safely re-binds chokidar file watchers and redirects SSE live state streams without server restarts | ✓ SATISFIED | Implemented via `WorkspaceManager.switchWorkspace`, `POST /api/projects/active`, watcher/collabDb closing, and SSE event broadcast. |

---

## Anti-Patterns Found

None detected.
- No `TODO`, `FIXME`, or `XXX` debt markers in modified phase files.
- No stubbed returns or mock empty data.
- Resource cleanup (watcher closing, database closing) is implemented with explicit async awaiting and lock synchronization.

---

## Human Verification Required

None. All scanner, switching, sidecar isolation, and routing behaviors are programmatic and exhaustively validated by automated integration tests.

---

## Summary

Phase 12 has achieved its goal completely. The backend now provides:
1. Recursive filesystem scanning bounded to safe depth limits with exclusion of heavy folders.
2. Lightweight, AST-free metadata extraction of project summaries from `PROJECT.md` and `STATE.md`.
3. Safe, race-free dynamic workspace switching via `WorkspaceManager` that disposes old Chokidar watchers and SQLite sidecar connections before re-binding to target repositories and broadcasting live SSE events.
4. Seamless Fastify route integration for `/api/projects/scan`, `/api/projects/current`, and `/api/projects/active`, with dynamic per-request context resolution.

All 15 targeted tests and all 110 server tests pass without errors or resource leaks.

---

_Verified: 2026-11-10T19:00:00Z_  
_Verifier: GSD Verifier Agent_
