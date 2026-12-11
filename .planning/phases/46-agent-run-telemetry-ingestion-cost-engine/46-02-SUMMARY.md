---
phase: 46-agent-run-telemetry-ingestion-cost-engine
plan: 02
subsystem: server/telemetry
tags:
  - telemetry
  - sse
  - cost-engine
  - fastify
  - live-tailing
status: complete
requires:
  - 46-01
provides:
  - TELEMETRY_CHUNK_RECEIVED SSE broadcast
  - TELEMETRY_RUN_COMPLETED SSE broadcast
  - GET /api/telemetry/runs
  - GET /api/telemetry/runs/:id
  - GET /api/telemetry/pricing
  - PUT /api/telemetry/pricing
affects:
  - packages/shared/src/events.ts
  - packages/server/src/services/telemetry-service.ts
  - packages/server/src/routes/telemetry-api.ts
  - packages/server/src/server.ts
tech-stack:
  added: []
  patterns:
    - Line-offset incremental file tailing with fs.watch and debounce (min 100ms)
    - SSE Hub real-time chunk streaming with sequence tracking and replay buffer
    - Fastify REST route plugins with project-scoped routing fallback
key-files:
  created:
    - packages/server/src/services/telemetry-service.ts
    - packages/server/src/routes/telemetry-api.ts
    - packages/server/test/telemetry-api.test.ts
  modified:
    - packages/shared/src/events.ts
    - packages/server/src/server.ts
decisions:
  - "TelemetryService supports optional includeExternalHarnesses flag to enable scanning Antigravity (~/.gemini/antigravity/brain/*/logs) and Claude (~/.claude/logs) directories in production while isolating unit tests."
  - "fs.watch events are debounced with minimum 100ms throttle (T-46-05) to prevent event storming during rapid agent tool executions."
metrics:
  duration: 6m
  completed_date: "2026-11-30"
actuals:
  tokens: 42000
  tasks: 2
  commits: 2
  plan_head_before: "686441e8c751a7b45ba10d8a571f5ce0b28e45aa"
  plan_head_after: "f84c6682f6fca780361ce2f2a71f00ea65181b52"
---

# Phase 46 Plan 02: Telemetry Ingestion Coordinator, Live SSE Streaming, & REST Endpoints Summary

Delivered the TelemetryService coordinator with multi-harness run discovery, debounced fs.watch live file tailing, Fastify SSE event broadcasting (`TELEMETRY_CHUNK_RECEIVED`, `TELEMETRY_RUN_COMPLETED`), and complete Fastify REST API endpoints for telemetry runs, run detail, and pricing configuration.

## Key Changes

1. **SSE Telemetry Event Schemas (`packages/shared/src/events.ts`)**:
   - Defined `TelemetryChunkPayloadSchema` and `TelemetryRunCompletedPayloadSchema`.
   - Registered `TELEMETRY_CHUNK_RECEIVED` and `TELEMETRY_RUN_COMPLETED` in `StreamEventTypeSchema` and `StreamEventPayloadMap`.

2. **TelemetryService Coordinator (`packages/server/src/services/telemetry-service.ts`)**:
   - Implemented `discoverRuns()` scanning `.planning/logs/`, `.planning/runs/`, Antigravity brain transcripts, and Claude execution logs.
   - Implemented line-offset tracking with `fs.watch` and debouncing (min 100ms) in `watchRun(filePath, runId)` and `processNewLogLines(runId)`.
   - Dispatches `TELEMETRY_CHUNK_RECEIVED` when new turns are parsed and `TELEMETRY_RUN_COMPLETED` when the agent run finishes.

3. **Fastify REST Endpoints (`packages/server/src/routes/telemetry-api.ts` & `server.ts`)**:
   - Exposed `GET /api/telemetry/runs` with optional query filtering (`?phase=&harness=`).
   - Exposed `GET /api/telemetry/runs/:id` returning complete run details with turn breakdown, tool spans, and micro-cent costs (404 on unknown runs).
   - Exposed `GET /api/telemetry/pricing` and `PUT /api/telemetry/pricing` with non-negative Zod rate validation (Mitigation T-46-03).
   - Provided project-scoped aliases: `/api/v1/projects/:projectId/telemetry/runs` and `runs/:runId`.

4. **Integration Test Suite (`packages/server/test/telemetry-api.test.ts`)**:
   - Verified log discovery, live file tailing, debounced SSE broadcasting, REST queries, and error validation.

## Deviations from Plan

### Auto-fixed Issues
- **1. [Rule 1 - Bug] External harness log directory scanning in unit test environment**
  - **Found during:** Task 1 test run
  - **Issue:** `discoverRuns()` scanned the user's host machine `~/.gemini/antigravity/brain/*/logs` directory which contained pre-existing host logs, skewing test counts in test temporary directories.
  - **Fix:** Added `includeExternalHarnesses` option (defaulting to `true` in production, set to `false` in mock test harness).
  - **Files modified:** `packages/server/src/services/telemetry-service.ts`, `packages/server/test/telemetry-api.test.ts`
  - **Commit:** `ecad000`

## Self-Check: PASSED
- Created `packages/server/src/services/telemetry-service.ts`: FOUND
- Created `packages/server/src/routes/telemetry-api.ts`: FOUND
- Created `packages/server/test/telemetry-api.test.ts`: FOUND
- Commits `ecad000` and `f84c668` verified in git history.
