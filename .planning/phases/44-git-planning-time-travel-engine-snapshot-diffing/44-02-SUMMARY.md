---
phase: 44-git-planning-time-travel-engine-snapshot-diffing
plan: 02
subsystem: server
tags:
  - git
  - timeline
  - time-travel
  - diff
  - fastify
  - rest-api
dependency_graph:
  requires:
    - 44-01
  provides:
    - TIME-03
  affects:
    - packages/server
    - packages/shared
tech_stack:
  added: []
  patterns:
    - structural-ast-diffing
    - fastify-plugin
    - abort-signal-cancellation
    - schema-validation
key_files:
  created:
    - packages/server/src/services/planning-diff-engine.ts
    - packages/server/src/routes/timeline-api.ts
    - packages/server/test/planning-diff-engine.test.ts
    - packages/server/test/timeline-api.test.ts
  modified:
    - packages/server/src/server.ts
    - packages/server/src/services/git-timeline-service.ts
    - packages/shared/src/types.ts
decisions:
  - "D-44-04: Resolved circular ESM module dependency by pruning redundant timeline export from shared types.ts."
  - "D-44-05: Expanded commit hash validation regex to permit git revision syntax (~, ^) enabling relative queries like HEAD~1."
metrics:
  duration: 11m
  completed_date: "2026-11-29"
status: complete
actuals:
  tokens: 11482
  tasks: 2
  commits: 2
  plan_head_before: 8cba5069ffc218b0909faecdd7a5867be335965b
  plan_head_after: e8f412daeb901d22d0d498dde8e3a40f4f337ce5
---

# Phase 44 Plan 02: PlanningDiffEngine & Fastify Timeline API Summary

Strongly-typed structural AST planning diff engine and non-blocking Fastify timeline REST endpoints (`/api/timeline/commits`, `/api/timeline/snapshot/:hash`, `/api/timeline/diff`, and `/api/v1/projects/:id/timeline/*` aliases) with request abort forwarding and schema validation.

## Key Changes

1. **Structural AST Planning Diff Engine (`PlanningDiffEngine`)**:
   - Implemented `computeDiff(fromSnapshot, toSnapshot, options)` in `packages/server/src/services/planning-diff-engine.ts`.
   - Computes phase-level delta states (`added`, `modified`, `removed`, `unchanged`).
   - Computes plan-level delta states (`added`, `modified`, `removed`, `unchanged`) with `tasksAdded` and `tasksCompleted` metrics.
   - Computes requirement status transitions (`added`, `completed`, `regressed`, `unchanged`, `removed`).
   - Aggregates comprehensive summary metrics (`changedPlanCount`, `addedTaskCount`, `completedTaskCount`, `requirementTransitionsCount`, `phasesAdded`, `phasesModified`, `phasesRemoved`).
   - Validated 100% against `TimelineDiffResultSchema`.

2. **Fastify Timeline API Endpoints (`timelineApiRoutes`)**:
   - Implemented `packages/server/src/routes/timeline-api.ts` with Fastify plugin architecture.
   - `GET /api/timeline/commits` & `GET /api/v1/projects/:id/timeline/commits`: Returns commit log touching `.planning/` with 3-state domain classification.
   - `GET /api/timeline/snapshot/:hash` & `GET /api/v1/projects/:id/timeline/snapshot/:hash`: Returns historical or live project snapshot with cache indicator.
   - `GET /api/timeline/diff` & `GET /api/v1/projects/:id/timeline/diff`: Accepts `?from=<commitA>&to=<commitB>` (defaulting `to` to `working-tree`) and computes structural AST diff.
   - Attached `getRequestAbortSignal` forwarding on `req.raw.on('close')` to drop in-flight git queries on cancelled client requests (T-44-04).
   - Enforced strict regex parameter validation on commit hashes and project IDs to eliminate command injection and traversal threats (T-44-03).
   - Registered plugin in `packages/server/src/server.ts`.

3. **Comprehensive Test Suites**:
   - `packages/server/test/planning-diff-engine.test.ts`: 7 unit test suites testing identical snapshots, phase/plan additions, modifications, task completion deltas, requirement transitions, and removals.
   - `packages/server/test/timeline-api.test.ts`: 12 integration test suites verifying all endpoint routes, project alias paths, parameter validation, default query handling, and tamper rejection.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Circular ESM dependency in `@gsd-viz/shared`**
- **Found during:** Task 1 test run.
- **Issue:** `packages/shared/src/types.ts` was exporting `* from './types/timeline.js'`, which in turn imported `ProjectSnapshotSchema` from `../types.js`, creating an ESM Temporal Dead Zone cycle.
- **Fix:** Removed redundant `export * from './types/timeline.js'` from `types.ts` since `packages/shared/src/index.ts` already exports `./types/timeline.js`.
- **Files modified:** `packages/shared/src/types.ts`.
- **Commit:** `179279b`.

**2. [Rule 1 - Bug] Strict commit hash regex blocked relative git references (`HEAD~1`)**
- **Found during:** Task 2 implementation.
- **Issue:** Commit hash validation regex in `GitTimelineService` used `/^[a-zA-Z0-9_.-]+$/`, which rejected `~` and `^` in valid relative revisions like `HEAD~1`.
- **Fix:** Updated regex in `GitTimelineService` and `timeline-api.ts` to `/^[a-zA-Z0-9_.~^-]+$/`, preserving command injection safety while allowing standard git relative references.
- **Files modified:** `packages/server/src/services/git-timeline-service.ts`.
- **Commit:** `e8f412d`.

## Self-Check: PASSED

- Created files exist:
  - `packages/server/src/services/planning-diff-engine.ts`: FOUND
  - `packages/server/src/routes/timeline-api.ts`: FOUND
  - `packages/server/test/planning-diff-engine.test.ts`: FOUND
  - `packages/server/test/timeline-api.test.ts`: FOUND
- Commits exist:
  - `179279b`: FOUND
  - `e8f412d`: FOUND
