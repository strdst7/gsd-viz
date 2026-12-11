---
phase: 06-graph-analytics-anomaly-detection-consolidated-alerting
plan: 02
subsystem: analytics
tags:
  - brandes-centrality
  - betweenness-centrality
  - bottleneck-detection
  - milestone-drift
  - fastify-rest-api
  - alerts
status: complete
requires:
  - 06-01
provides:
  - Brandes betweenness centrality algorithm for DAG bottleneck analysis
  - Milestone drift calculation engine measuring wave stalls and blocked paths
  - Fastify REST endpoint GET /api/analytics/alerts with SHA-256 caching
affects:
  - packages/shared/src/types.ts
  - packages/server/src/analytics/brandes-centrality.ts
  - packages/server/src/analytics/milestone-drift.ts
  - packages/server/src/analytics/index.ts
  - packages/server/src/routes/analytics-api.ts
  - packages/server/src/server.ts
  - packages/server/test/analytics-centrality.test.ts
  - packages/server/test/analytics-drift.test.ts
  - packages/server/test/analytics-routes.test.ts
decisions:
  - Implement Brandes betweenness centrality in O(V * E) on unweighted DAGs using BLOCKS edges only and BFS traversal with backward dependency accumulation
  - Normalize centrality scores to [0, 1] relative to the maximum observed score and compute reachable downstream descendant counts
  - Calculate milestone drift by identifying blocked plans in active phases and detecting wave sequencing inversions (later waves active while earlier waves are incomplete)
  - Cache REST /api/analytics/alerts payloads using a SHA-256 digest of snapshot state, mitigating repeated computation DoS (T-06-03)
metrics:
  duration: 12m
  completed_date: "2026-11-10"
actuals:
  tokens: 42000
  tasks: 3
  commits: 3
---

# Phase 6 Plan 2: Brandes Centrality, Milestone Drift & Analytics Alerts REST API Summary

Brandes' betweenness centrality algorithm for DAG bottleneck detection, milestone execution drift calculator, and Fastify REST endpoint `GET /api/analytics/alerts` with caching and security headers.

## Overview

Plan 06-02 expands the Phase 6 graph analytics suite by identifying structural execution bottlenecks and schedule drift across project milestones. It provides an exact Brandes betweenness centrality implementation tailored for directed acyclic execution graphs, evaluates wave-sequenced execution drift, and exposes the aggregated graph anomalies and bottleneck metrics via `GET /api/analytics/alerts` in Fastify.

## Key Changes

1. **Shared Schemas (`packages/shared/src/types.ts`)**:
   - Added `BottleneckMetricSchema` and exported `BottleneckMetric` type (`{ nodeId, score, normalizedScore, dependentCount }`).
   - Rebuilt `@gsd-viz/shared`.

2. **Brandes Betweenness Centrality Engine (`packages/server/src/analytics/brandes-centrality.ts`)**:
   - Implemented `computeBetweennessCentrality`, `computeBrandesMetrics`, and `identifyBottlenecks`.
   - Utilizes Brandes' algorithm: forward BFS shortest-path distance and path counting ($\sigma$), followed by reverse stack accumulation of dependency ratios ($\delta$).
   - Flags structural bottleneck plans where normalized centrality $\ge 0.3$, computing the exact count of downstream dependent plans that would be paralyzed by delays.
   - Mitigates T-06-SC by avoiding external math libraries and executing standard collection algorithms.

3. **Milestone Drift Calculation Engine (`packages/server/src/analytics/milestone-drift.ts`)**:
   - Implemented `calculateMilestoneDrift(snapshot: ProjectSnapshot)`.
   - Detects out-of-order wave execution: flags warnings when plans in later waves are in-progress or completed while earlier waves remain incomplete.
   - Detects critical blockers: flags phases with blocked plans on execution paths and computes the execution slip ratio percentage.
   - Detects stalled progress: flags phases with $< 30\%$ progress when subsequent phases are already waiting on their completion.

4. **Fastify REST API (`packages/server/src/routes/analytics-api.ts` & `src/server.ts`)**:
   - Registered `GET /api/analytics/alerts` under `analyticsApiRoutes`.
   - Aggregates cycle anomalies (Tarjan SCC), orphan/integrity anomalies, bottleneck anomalies (Brandes), and milestone drift anomalies.
   - Implements snapshot SHA-256 digest in-memory caching to eliminate redundant computations on repeated queries (mitigating T-06-03).
   - Returns structured JSON `{ timestamp, summary, anomalies, bottlenecks }`.

5. **Test Coverage (`packages/server/test/`)**:
   - `analytics-centrality.test.ts`: Linear chains, diamond DAGs, hourglass chokepoints, disconnected nodes, and `REFERENCES` edge exclusions (5 tests).
   - `analytics-drift.test.ts`: Healthy milestones, blocked plans, completed phases, and lagging progress (4 tests).
   - `analytics-routes.test.ts`: Fastify route injection test for `GET /api/analytics/alerts` payload schema validation and snapshot caching behavior (2 tests).
   - All 53 server tests pass cleanly.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- `npm run --prefix packages/shared build`: Succeeded with zero errors.
- `node --import tsx --test packages/server/test/analytics-centrality.test.ts`: 5/5 tests passed.
- `node --import tsx --test packages/server/test/analytics-drift.test.ts`: 4/4 tests passed.
- `node --import tsx --test packages/server/test/analytics-routes.test.ts`: 2/2 tests passed.
- Entire server test suite (`npm test --prefix packages/server`): 53/53 tests passed across 14 suites.

## Self-Check: PASSED
- `packages/shared/src/types.ts`: FOUND
- `packages/server/src/analytics/brandes-centrality.ts`: FOUND
- `packages/server/src/analytics/milestone-drift.ts`: FOUND
- `packages/server/src/routes/analytics-api.ts`: FOUND
- `packages/server/src/analytics/index.ts`: FOUND
- `packages/server/src/server.ts`: FOUND
- `packages/server/test/analytics-centrality.test.ts`: FOUND
- `packages/server/test/analytics-drift.test.ts`: FOUND
- `packages/server/test/analytics-routes.test.ts`: FOUND
- Commit 8258278: FOUND
- Commit 01be51d: FOUND
- Commit cf3a69a: FOUND
