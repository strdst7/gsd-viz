# Phase 44 Context: Git Planning Time-Travel Engine & Snapshot Diffing

## Phase Overview
- **Phase Number:** 44
- **Phase Name:** Git Planning Time-Travel Engine & Snapshot Diffing
- **Milestone:** v2.1 Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter
- **Goal:** Provide non-destructive git plumbing and structural AST diffing over historical `.planning/` revisions without modifying or locking the working tree.
- **Requirements Covered:** TIME-02, TIME-03, TIME-06

---

## Decisions Locked

### 1. Non-Destructive Git Plumbing & Caching
- **Implementation Mechanism:** Read-only Git commands using `simple-git` plumbing (`git log -- .planning/`, `git show <commit>:<path>`).
- **Safety Invariant:** Absolutely zero `git checkout`, `git switch`, or index modifications.
- **Caching Strategy:** In-memory LRU cache storing up to 50 parsed commit planning trees (`simple-lru` or custom `Map`-based LRU) with commit hash keys to eliminate redundant spawned process latency, particularly on Windows.

### 2. 3-State Domain Model
- **Explicit States:**
  1. `COMMITTED_HISTORICAL`: Snapshots representing past recorded git commits.
  2. `COMMITTED_HEAD`: Snapshot of the latest committed state on current branch.
  3. `DIRTY_WORKING_TREE`: Virtual state representing unstaged/staged disk modifications in `.planning/` not yet committed.
- **Presentation:** Explicit status indicators in metadata payloads so the frontend scrubber can badge working changes without phantom diff regressions.

### 3. Structural Diff Calculation
- **Granularity:** Phase-level and Plan-level AST diffing:
  - Phase status: `added`, `modified`, `removed`, `unchanged`.
  - Plan status: `added`, `modified`, `removed`, `unchanged`.
  - Summary metrics: changed plan count, added/completed task count, requirement status transitions.
- **Output Contract:** Strongly-typed diff delta objects delivered via `/api/v1/projects/:id/timeline/diff?from=<commitA>&to=<commitB>` and `/api/v1/projects/:id/timeline/commits`.

---

## Technical Constraints & Boundaries
- Non-blocking async endpoints in Fastify (`@gsd-viz/server`).
- Schema contracts shared in `@gsd-viz/shared` via Zod.
- Must handle missing `.planning/` files in very early historical commits gracefully (returning empty/initial state rather than 500 errors).
- Abort controller integration on git command calls to discard superseded scrubbing requests during fast slider interactions.
