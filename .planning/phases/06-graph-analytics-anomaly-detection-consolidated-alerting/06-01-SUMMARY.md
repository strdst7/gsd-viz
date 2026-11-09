---
phase: 06-graph-analytics-anomaly-detection-consolidated-alerting
plan: 01
subsystem: analytics
tags:
  - tarjan-scc
  - cycle-detection
  - orphan-audit
  - anomalies
  - graph-analytics
status: complete
requires:
  - Phase 1 (Core E2E Walking Skeleton)
  - Phase 2 (Watcher & State Ratchet Engine)
provides:
  - Tarjan Strongly Connected Components (SCC) cycle detection engine
  - Orphan task and unmapped requirement audit engine
  - Snapshot-to-graph analytics adaptor
  - Shared Alert and Anomaly contracts (Zod & TypeScript)
affects:
  - packages/shared/src/types.ts
  - packages/shared/src/index.ts
  - packages/server/src/analytics/tarjan-cycle.ts
  - packages/server/src/analytics/orphan-audit.ts
  - packages/server/src/analytics/graph-builder.ts
  - packages/server/src/analytics/index.ts
  - packages/server/test/analytics-tarjan.test.ts
  - packages/server/test/analytics-orphan.test.ts
decisions:
  - Filter cycle detection strictly to typed BLOCKS dependencies, ignoring REFERENCES edges to prevent false positive alerts on cross-document mentions
  - Implement zero-dependency in-house Tarjan SCC algorithm with bounded maximum node limits (<5000 nodes) mitigating DoS risks
  - Sanitize requirement titles and descriptions in orphan audit anomalies mitigating metadata leakage
metrics:
  duration: 15m
  completed_date: "2026-11-10"
actuals:
  tokens: 38000
  tasks: 3
  commits: 3
---

# Phase 6 Plan 1: Tarjan SCC Cycle Detection & Orphan Audit Engine Summary

Core topological cycle detection engine using Tarjan's Strongly Connected Components algorithm alongside orphan task and unmapped requirement auditing for GSD project execution graphs.

## Overview

Plan 06-01 establishes the foundational graph analytics layer for Phase 6. It introduces shared schemas for alerts, anomalies, and typed dependency edges (`BLOCKS` vs `REFERENCES`), implements Tarjan's SCC algorithm with cycle path sequence reconstruction, and delivers an audit engine that cross-references requirements, plans, and prerequisite dependencies across `ProjectSnapshot` payloads.

## Key Changes

1. **Shared Schemas (`packages/shared/src/types.ts`)**:
   - Defined `EdgeTypeSchema` (`BLOCKS`, `REFERENCES`), `DependencyEdgeSchema`, `AlertSeveritySchema`, `AnomalyTypeSchema`, and `AnomalySchema`.
   - Exported TypeScript types and built the `@gsd-viz/shared` package.

2. **Tarjan SCC Cycle Detector (`packages/server/src/analytics/tarjan-cycle.ts`)**:
   - Implemented `detectDependencyCycles(nodes, edges, options)`.
   - Strictly filters edges to `type === 'BLOCKS'`, safely disregarding informational `REFERENCES` edges.
   - Computes SCCs using `index`, `lowlink`, `stack`, and `onStack` maps.
   - For non-trivial SCCs (> 1 node or self-loops), reconstructs directed cycle path sequences (e.g., `01-01 -> 01-02 -> 01-01`).
   - Mitigates T-06-01 by enforcing bounded node counts.

3. **Orphan & Integrity Auditor (`packages/server/src/analytics/orphan-audit.ts`)**:
   - Implemented `auditOrphansAndIntegrity(snapshot)`.
   - Detects unmapped requirements defined in `REQUIREMENTS.md` that are omitted from roadmap phases and plans (warning).
   - Flags plans referencing non-existent requirements (warning).
   - Detects missing prerequisite plan dependencies referenced in `depends_on` (critical).
   - Mitigates T-06-02 via text sanitization.

4. **Snapshot-to-Graph Adaptor (`packages/server/src/analytics/graph-builder.ts`)**:
   - Translates `ProjectSnapshot` phases and plans into `{ nodes, edges }` with typed `BLOCKS` and `REFERENCES` relationships.
   - Exposes `runStructuralAudits(snapshot)` combining cycle detection and orphan auditing.

5. **Test Coverage (`packages/server/test/analytics-tarjan.test.ts`, `analytics-orphan.test.ts`)**:
   - Comprehensive test suites covering DAGs, 2-node cycles, 3-node cycles, disjoint cycles, self-loops, `REFERENCES` edge filtering, DoS node thresholds, orphan requirement warnings, broken requirement references, missing plan prerequisites, and end-to-end snapshot structural auditing.
   - All 42 server tests pass cleanly.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- `npm run --prefix packages/shared build`: Succeeded with zero errors.
- `node --import tsx --test packages/server/test/analytics-tarjan.test.ts`: 8/8 tests passed.
- `node --import tsx --test packages/server/test/analytics-orphan.test.ts`: 4/4 tests passed.
- Full server test suite: 42/42 tests passed across 11 test suites.

## Self-Check: PASSED
- `packages/shared/src/types.ts`: FOUND
- `packages/server/src/analytics/tarjan-cycle.ts`: FOUND
- `packages/server/src/analytics/orphan-audit.ts`: FOUND
- `packages/server/src/analytics/graph-builder.ts`: FOUND
- `packages/server/src/analytics/index.ts`: FOUND
- `packages/server/test/analytics-tarjan.test.ts`: FOUND
- `packages/server/test/analytics-orphan.test.ts`: FOUND
- Commit a242c3a: FOUND
- Commit acc0d8f: FOUND
- Commit b32ae54: FOUND
