---
phase: 44-git-planning-time-travel-engine-snapshot-diffing
plan: 01
subsystem: backend
tags:
  - git-plumbing
  - time-travel
  - lru-cache
  - simple-git
  - 3-state-domain
  - zod
requires: []
provides:
  - "@gsd-viz/shared timeline domain schemas and 3-state classification models"
  - "GitTimelineService read-only git show / ls-tree historical planning tree extractor"
  - "In-memory 50-item LRU cache for ProjectSnapshot historical revisions"
  - "3-state domain classification: COMMITTED_HISTORICAL, COMMITTED_HEAD, DIRTY_WORKING_TREE"
  - "Non-destructive pre-.planning empty snapshot fallback and AbortSignal cancellation"
affects:
  - packages/shared
  - packages/server
tech-stack:
  added:
    - simple-git: "^4.1.0"
    - diff: "^9.0.0"
    - "@types/diff": "^7.0.2"
  patterns:
    - "Non-destructive read-only git show / git ls-tree plumbing queries without checkout or disk mutation"
    - "50-item bounded Map-based LRU eviction with Promotion-on-Access"
    - "3-state domain model tagging (COMMITTED_HISTORICAL, COMMITTED_HEAD, DIRTY_WORKING_TREE)"
    - "Graceful pre-.planning empty snapshot synthesis without throwing 500"
    - "AbortSignal propagation and parameter sanitization with strict regex ^[a-zA-Z0-9_.-]+$"
key-files:
  created:
    - packages/shared/src/types/timeline.ts
    - packages/server/src/services/git-timeline-service.ts
    - packages/server/test/git-timeline-service.test.ts
  modified:
    - packages/shared/src/types.ts
    - packages/shared/src/index.ts
    - packages/server/package.json
    - package-lock.json
decisions:
  - "Employed simple-git read-only plumbing (git show, git ls-tree, git log) to extract historical .planning/ revisions without modifying the working tree or index."
  - "Implemented an exact 50-item Map-based LRU cache with promotion-on-access to eliminate redundant git process spawns on scrubbing slider drag."
  - "Classified timeline states into DIRTY_WORKING_TREE, COMMITTED_HEAD, and COMMITTED_HISTORICAL to eliminate phantom diff regressions."
  - "Integrated AbortSignal support across git inspection routines to cancel superseded timeline queries immediately."
  - "Enforced strict regex ^[a-zA-Z0-9_.-]+$ on commit hash parameters preventing CLI argument injection (T-44-01)."
metrics:
  duration: 12m
  completed_date: "2026-11-29"
status: complete
actuals:
  tokens: 10672
  tasks: 2
  commits: 2
  plan_head_before: "53e96c06d4e2b8a6b11aaf70f27b05f1897b016b"
  plan_head_after: "116bb7200330fcde2b1f6330806db448e09eacbb"
---

# Phase 44 Plan 01: Git Planning Time-Travel Engine & Snapshot Diffing Summary

Non-destructive simple-git plumbing tree extractor, 50-item in-memory LRU cache, 3-state domain model (COMMITTED_HISTORICAL, COMMITTED_HEAD, DIRTY_WORKING_TREE), and shared timeline Zod schemas.

## Overview

Plan 44-01 delivers the foundational backend infrastructure for Git planning time-travel, fulfilling TIME-02, TIME-06, D-01, and D-02:
1. **Shared Timeline Domain Schemas (`packages/shared/src/types/timeline.ts`)**: Built comprehensive Zod schemas and TypeScript interfaces for `TimelineStateType` (COMMITTED_HISTORICAL, COMMITTED_HEAD, DIRTY_WORKING_TREE), `TimelineCommitItem`, `TimelineDiffResult`, `PlanDiffDelta`, `PhaseDiffDelta`, `RequirementDiffDelta`, and API response wrappers (`TimelineCommitsResponse`, `TimelineSnapshotResponse`).
2. **Read-Only Git Plumbing Service (`packages/server/src/services/git-timeline-service.ts`)**: Implemented `GitTimelineService` using scoped `simple-git` plumbing commands (`git.log`, `git.show`, `git.raw ls-tree`). It reads historical `.planning/` snapshots directly from git object storage without invoking `git checkout` or `git switch`, avoiding working-tree locks or disk contamination.
3. **50-Item In-Memory LRU Cache**: Implemented a bounded `Map`-based LRU cache with promotion-on-access and capacity eviction at 50 entries, accompanied by `getCacheStats()` (`size`, `capacity`, `hits`, `misses`) and `clearCache()`, eliminating repetitive child process spawns during scrubbing.
4. **3-State Domain Model & Live Dirty Detection**: Integrated working-tree inspection via `git.status(['--', '.planning'])`. Synthesizes a virtual top commit item (`hash: 'working-tree'`, `shortHash: 'DIRTY'`, `stateType: 'DIRTY_WORKING_TREE'`) whenever uncommitted edits exist in `.planning/`. Evaluates current branch HEAD commit and tags `COMMITTED_HEAD`, tagging older commits as `COMMITTED_HISTORICAL`.
5. **Edge Case Resilience & Security**: Commits prior to `.planning` creation resolve gracefully to empty initial snapshots (`phases: []`, `requirements: []`, zeroed metrics) without throwing 500 errors. Strict regex validation (`^[a-zA-Z0-9_.-]+$`) secures commit hash arguments (T-44-01), and `AbortSignal` cancellation stops in-flight queries immediately (T-44-02).

## Requirements Verified

- **TIME-02**: Verified that historical `.planning/` tree snapshots are extracted using non-destructive git plumbing (`git show`, `git ls-tree`) without modifying or checking out the working tree.
- **TIME-06**: Verified that snapshots and timeline commits are tagged accurately with the 3-state domain model (`COMMITTED_HISTORICAL`, `COMMITTED_HEAD`, `DIRTY_WORKING_TREE`), detecting uncommitted working tree edits without phantom diff regressions.

## Verification Results

- Shared package build: `npm run --workspace=@gsd-viz/shared build` passed cleanly.
- Monorepo typecheck: `npm run typecheck` passed cleanly across workspaces.
- Full server unit test suite: `node --import tsx --test packages/server/test/git-timeline-service.test.ts` passed 13/13 tests across 5 test suites in 11.9s:
  - `Plumbing & Commit Extraction (TIME-02, D-01)`: 4/4 passing (commits list, HEAD snapshot extraction, metadata response with cache flag, commits response).
  - `3-State Domain Model (TIME-06, D-02)`: 3/3 passing (COMMITTED_HEAD / COMMITTED_HISTORICAL tagging, live working-tree resolution, synthetic DIRTY_WORKING_TREE commit generation in test repo).
  - `In-Memory LRU Cache (TIME-02, D-01)`: 3/3 passing (repeated queries served from cache with hits recorded, 50-item boundary enforcement, least-recently-used eviction with access promotion).
  - `Graceful Fallback & Edge Cases`: 3/3 passing (empty snapshot on revisions without `.planning/`, commit hash sanitization against tampering T-44-01, AbortSignal cancellation T-44-02).

## Deviations from Plan

None - plan executed exactly as specified.

## Threat Model Compliance

- **T-44-01 (Tampering / Argument Injection)**: Mitigated by validating commit hash parameter format using regex `^[a-zA-Z0-9_.-]+$` before passing to git show and restricting tree paths strictly to `.planning/`.
- **T-44-02 (Denial of Service / Process Exhaustion)**: Mitigated by bounding in-memory LRU cache to 50 items and integrating `AbortSignal` to terminate superseded git child processes.
- **T-44-SC (Supply Chain)**: Verified `simple-git` (^4.1.0) and `diff` (^9.0.0) with zero unauthorized packages.

## Self-Check: PASSED

- All 3 key files created and verified on disk:
  - `packages/shared/src/types/timeline.ts`
  - `packages/server/src/services/git-timeline-service.ts`
  - `packages/server/test/git-timeline-service.test.ts`
- Commits `613faaa` and `116bb72` confirmed in git history.
