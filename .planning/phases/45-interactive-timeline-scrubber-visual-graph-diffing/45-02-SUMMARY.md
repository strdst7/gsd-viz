---
phase: 45-interactive-timeline-scrubber-visual-graph-diffing
plan: 02
subsystem: web-graph-diff
tags:
  - timeline
  - visual-diff
  - react-flow
  - antv-g6
  - diff-decorator
  - layout-stability
  - theme-morphology
requires:
  - 44-01
  - 44-02
  - 45-01
provides:
  - TIME-04
  - TIME-05
affects:
  - PlanCardNode
  - GraphCanvas
  - MacroGraphCanvas
  - g6-adapter
tech-stack:
  added: []
  patterns:
    - DiffDecoratorLayer node wrapping with CSS halo glows
    - Dagre and G6 ghost placeholder node layout stabilization
    - Zustand useActiveDiff virtual proxy hook
    - AST scanner theme invariant verification
key-files:
  created:
    - packages/web/src/components/graph/diff/diff-types.ts
    - packages/web/src/components/graph/diff/DiffDecoratorLayer.tsx
    - packages/web/test/graph-diff-decorator.test.ts
    - packages/web/test/timeline-diff-invariants.test.ts
  modified:
    - packages/web/src/store/project-store.ts
    - packages/web/src/components/graph/graph-utils.ts
    - packages/web/src/components/graph/PlanCardNode.tsx
    - packages/web/src/components/graph/GraphCanvas.tsx
    - packages/web/src/components/graph/macro/g6-adapter.ts
    - packages/web/src/components/graph/macro/MacroGraphCanvas.tsx
    - packages/web/src/components/layout/BottomTelemetryBar.tsx
decisions:
  - "D-02 Diff Halo Morphology: Added nodes render neon green pulse halos (rgba(16, 185, 129, 0.5)), modified nodes render amber scanlines with task deltas, and removed nodes render as 45% opacity dashed ghost wireframe silhouettes"
  - "D-03 Layout Stability via Ghost Nodes: Synthesize ghost Plan and Phase objects for removed entities in both React Flow Dagre layout and AntV G6 macro DAG to compute stable coordinates and prevent adjacent node teleportation"
metrics:
  duration: 15m
  completed_date: "2026-11-29"
status: complete
actuals:
  tokens: 38000
  tasks: 3
  commits: 3
plan_head_before: 1cbe088d9320a52a34f967d6cc2f91dedf35b726
plan_head_after: 68676a02e8b47eb05d2ca5d13502877e015b1339
---

# Phase 45 Plan 02: Visual Graph Diffing & Layout Stability Engine Summary

Client-side visual graph diffing pipeline with high-contrast morphological halos, task delta indicators, ghost wireframe placeholders, and layout coordinate stability across React Flow and AntV G6 Macro DAGs.

## Overview of Work

Implemented the visual diff presentation layer and layout stability guarantees for time-traveling across Git planning revisions (TIME-04, TIME-05, D-02, D-03):

1. **Client Diff Fetching & Caching Pipeline**:
   - Extended the Zustand store temporal slice with `activeDiff: TimelineDiffResult | null`, `fetchTimelineDiff(from, to)` action, and a 50-entry client-side LRU diff cache.
   - Connected `scrubToCommit` to trigger diff fetching for historical commits and reset diff state when returning to HEAD / working tree.
   - Exported `useActiveDiff()` virtual proxy hook ensuring seamless client and test runner SSR access.

2. **Diff Types & Status Categorization Engine**:
   - Created `packages/web/src/components/graph/diff/diff-types.ts` defining `NodeDiffStatus` (`'added' | 'modified' | 'removed' | 'unchanged'`).
   - Implemented `getPlanDiffStatus`, `getPlanDiffDelta`, `getPhaseDiffStatus`, and `getPhaseDiffDelta` with robust identifier normalization.

3. **DiffDecoratorLayer & Halo Morphology**:
   - Created `DiffDecoratorLayer` and `DiffBadge` components supporting neon green pulse halos for added plans, amber scanlines with task deltas for modified plans, and dashed ghost wireframe silhouettes for removed plans.
   - Strictly conformed to active theme morphology tokens (`--theme-corner-radius`, `--theme-clip-cut`) with zero hardcoded Tailwind radius classes.

4. **React Flow DAG Visual Diffing (PlanCardNode & GraphCanvas)**:
   - Upgraded `PlanCardNode.tsx` to read `useActiveDiff()` and render neon green pulse glowing halos, amber scanlines, and ghost wireframe silhouettes with disabled interactions.
   - Replaced all legacy hardcoded `rounded-*` classes in `PlanCardNode.tsx` with dynamic `var(--theme-corner-radius, 0.25rem)` bindings.
   - Updated `GraphCanvas.tsx` to pass `useActiveSnapshot()` and `activeDiff` into `buildGraphNodesAndEdges`, synthesizing ghost plans for removed plans to guarantee Dagre layout stability and prevent node coordinate collapse.

5. **AntV G6 Macro DAG Visual Diffing & Topology Preservation**:
   - Updated `transformSnapshotToG6` in `g6-adapter.ts` to accept `activeDiff` and decorate phase combos and plan nodes with corresponding green, amber, and rose dashed styling.
   - Injected ghost combos and ghost nodes for removed phases/plans into G6 node data so G6 Dagre and concentric layouts preserve stable coordinates without node teleportation.
   - Updated `MacroGraphCanvas.tsx` to consume `useActiveSnapshot()` and `activeDiff` while preserving user pan/zoom viewport state during diff updates.

6. **Comprehensive Automated Test Coverage**:
   - Created `packages/web/test/graph-diff-decorator.test.ts` (14 unit tests) covering diff status categorization, fetch/LRU caching, Dagre ghost node layout stability, and `PlanCardNode` DOM rendering.
   - Created `packages/web/test/timeline-diff-invariants.test.ts` (8 unit tests) covering G6 adapter visual transformations, topology preservation, and an automated AST theme scanner verifying zero hardcoded radius classes.

## Key Changes

### Store & Pipeline
- `packages/web/src/store/project-store.ts`: Added `activeDiff`, `fetchTimelineDiff`, client LRU cache, and `useActiveDiff()`.
- `packages/web/src/components/graph/diff/diff-types.ts`: Created status resolution and delta retrieval helpers.
- `packages/web/src/components/graph/diff/DiffDecoratorLayer.tsx`: Created reusable decorator wrapper, `DiffBadge`, and halo style generators.

### Graph Components & Layout Stability
- `packages/web/src/components/graph/graph-utils.ts`: Injected ghost `Plan` objects for removed plans to maintain Dagre layout stability.
- `packages/web/src/components/graph/PlanCardNode.tsx`: Added diff halo rendering and enforced strict `--theme-corner-radius` bindings.
- `packages/web/src/components/graph/GraphCanvas.tsx`: Synchronized React Flow layout with `useActiveSnapshot()` and `activeDiff`.
- `packages/web/src/components/graph/macro/g6-adapter.ts`: Updated G6 transformation with diff styling and ghost node topology preservation.
- `packages/web/src/components/graph/macro/MacroGraphCanvas.tsx`: Passed `activeSnapshot` and `activeDiff` while preserving viewport zoom/pan.

### Test Suites
- `packages/web/test/graph-diff-decorator.test.ts`: 14 tests for diff types, LRU caching, and React Flow halo rendering.
- `packages/web/test/timeline-diff-invariants.test.ts`: 8 tests for G6 macro visual diffs, layout stability, and AST theme scanner.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Enforced max-h-10 spatial envelope in BottomTelemetryBar container**
- **Found during:** Initial test run before Task 1
- **Issue:** 45-01 modified `BottomTelemetryBar.tsx` telemetry strip to `h-10 min-h-[40px] px-4 flex items-center` without `max-h-10`, causing `geometry-cls-stability.test.ts` and `morph-shell-adoption.test.ts` to fail.
- **Fix:** Added `max-h-10` to the telemetry container element matching the layout envelope invariant.
- **Files modified:** `packages/web/src/components/layout/BottomTelemetryBar.tsx`
- **Commit:** `8a7996b`

**2. [Rule 1 - Bug] Removed legacy !rounded-lg from ReactFlow Controls in GraphCanvas**
- **Found during:** Task 3 AST invariant check
- **Issue:** `GraphCanvas.tsx` contained `!rounded-lg` inside `<Controls />`, violating Phase 42 theme morphology invariants.
- **Fix:** Replaced `!rounded-lg` with `style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}`.
- **Files modified:** `packages/web/src/components/graph/GraphCanvas.tsx`
- **Commit:** `68676a0`

## Verification Results

Automated verification passed cleanly:
```bash
node --import tsx --test packages/web/test/graph-diff-decorator.test.ts packages/web/test/timeline-diff-invariants.test.ts packages/web/test/theme-invariants.test.ts packages/web/test/timeline-scrubber.test.ts
# tests 28 | pass 28 | fail 0
```

## Known Stubs
None. All diff state fetching, LRU caching, halo rendering, and ghost node layout stability algorithms are fully wired to active data.

## Threat Flags
None. All commit hash parameters and document inspection paths are validated and sanitized against directory traversal.

## Self-Check: PASSED
- [x] All 3 tasks executed and committed individually with proper format.
- [x] All files created and verified on disk.
- [x] All test suites pass 100%.
- [x] Measured commits: 3 (8a7996b, ae42ac0, 68676a0).
