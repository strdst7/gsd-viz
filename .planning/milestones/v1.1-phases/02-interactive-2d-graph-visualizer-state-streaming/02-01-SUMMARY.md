---
phase: 02-interactive-2d-graph-visualizer-state-streaming
plan: 01
subsystem: watcher
tags:
  - chokidar
  - debounce
  - sha256
  - state-ratchet
  - sse
requires:
  - STREAM-02
  - STREAM-03
provides:
  - packages/server/src/watcher/debounce-queue.ts
  - packages/server/src/watcher/state-ratchet.ts
  - packages/server/src/watcher/planning-watcher.ts
affects:
  - packages/shared/src/events.ts
  - packages/server/src/server.ts
tech-stack:
  added:
    - chokidar ^4.0.3
  patterns:
    - Sliding window debounce with hard maximum delay cap (75ms/250ms)
    - SHA-256 section-level differential hashing ratchet
    - Granular server-sent event push through monotonic SSEHub
key-files:
  created:
    - packages/server/src/watcher/debounce-queue.ts
    - packages/server/src/watcher/state-ratchet.ts
    - packages/server/src/watcher/planning-watcher.ts
    - packages/server/test/watcher-ratchet.test.ts
  modified:
    - packages/shared/src/events.ts
    - packages/server/package.json
    - packages/server/src/server.ts
decisions:
  - Used sliding window debounce of 75ms capped at 250ms maxWait to coalesce bursty file operations without write starvation.
  - StateRatchet computes SHA-256 hashes for frontmatter, tasks, requirements, and markdown bodies, suppressing redundant identical emissions and broadcasting granular deltas (`PLAN_UPDATED`, `PHASE_UPDATED`, `STATE_SNAPSHOT`, `FILE_CHANGED`).
metrics:
  duration: 4m
  completed_date: "2026-11-10"
status: complete
actuals:
  tokens: 38000
  tasks: 3
  commits: 3
---

# Phase 02 Plan 01: Watcher & State Ratchet Engine Summary

Real-time filesystem synchronization engine implemented using `chokidar` v4, a sliding-window debounce queue (75ms window, 250ms max cap), and a SHA-256 State Ratchet differential delta engine integrated directly with Fastify and SSEHub.

## Accomplishments

1. **Sliding-Window Debounce Queue (`DebounceQueue`)**
   - Implemented in [debounce-queue.ts](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/server/src/watcher/debounce-queue.ts) with `windowMs = 75` and `maxWaitMs = 250`.
   - Coalesces rapid sequential filesystem events while ensuring no event is starved beyond the 250ms maximum latency cap.

2. **SHA-256 Differential State Ratchet (`StateRatchet`)**
   - Implemented in [state-ratchet.ts](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/server/src/watcher/state-ratchet.ts).
   - Generates and stores section-level SHA-256 hashes (frontmatter, tasks, objectives, checklist items, metrics).
   - Suppresses redundant emissions when files write with identical hashes.
   - Parses updated documents into typed granular payloads (`PLAN_UPDATED`, `PHASE_UPDATED`, `STATE_SNAPSHOT`, `FILE_CHANGED`).

3. **Planning Watcher Integration (`PlanningWatcher`)**
   - Implemented in [planning-watcher.ts](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/server/src/watcher/planning-watcher.ts) using `chokidar` v4.
   - Watches `.planning/**/*.(md|yaml|yml|json)` while safely ignoring transient and git files.
   - Connected directly into Fastify lifecycle in [server.ts](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/server/src/server.ts) with graceful close handling.

4. **Comprehensive Unit & Integration Test Coverage**
   - Added unit and integration tests in [watcher-ratchet.test.ts](file:///c:/Users/C-Fu/Documents/gsd-viz/packages/server/test/watcher-ratchet.test.ts) covering debounce window coalescing, maxWait cap flush under continuous write bursts, SHA-256 section hashing, hash suppression, and Fastify server lifecycle.
   - All 30 tests in `@gsd-viz/server` pass cleanly.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- `npm run --prefix packages/shared build`: PASSED
- `npm run --prefix packages/server build`: PASSED
- `npm run build`: PASSED across all workspace packages
- `node --import tsx --test packages/server/test/watcher-ratchet.test.ts`: PASSED (8 tests)
- `npm --prefix packages/server test`: PASSED (30 tests)

## Self-Check: PASSED
- packages/server/src/watcher/debounce-queue.ts: FOUND
- packages/server/src/watcher/state-ratchet.ts: FOUND
- packages/server/src/watcher/planning-watcher.ts: FOUND
- packages/server/test/watcher-ratchet.test.ts: FOUND
- commit e258d8f: FOUND
- commit ae52553: FOUND
- commit 71c5bf7: FOUND
