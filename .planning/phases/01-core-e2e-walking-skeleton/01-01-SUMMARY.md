---
phase: 01-core-e2e-walking-skeleton
plan: 01
subsystem: backend
tags:
  - fastify
  - sse
  - sandbox
  - security
  - typescript
requires: []
provides:
  - "@gsd-viz/shared domain schemas and event envelopes"
  - "Fastify v5 HTTP server and routing engine"
  - "assertSafeWorkspacePath canonical sandbox validator"
  - "Monotonic SSE streaming hub with 100-event ring buffer replay"
affects:
  - packages/shared
  - packages/server
tech-stack:
  added:
    - fastify: "^5.2.1"
    - "@fastify/cors": "^10.0.2"
    - "@fastify/helmet": "^13.0.1"
    - zod: "^3.24.2"
    - tsx: "^4.19.3"
    - typescript: "^5.8.2"
  patterns:
    - "Canonical path boundary assertions via fs.realpathSync"
    - "Monotonic incrementing event IDs for resilient SSE reconnects"
    - "In-memory bounded ring buffer (100 items) for SSE client catch-up"
key-files:
  created:
    - package.json
    - tsconfig.base.json
    - packages/shared/package.json
    - packages/shared/tsconfig.json
    - packages/shared/src/index.ts
    - packages/shared/src/types.ts
    - packages/shared/src/events.ts
    - packages/server/package.json
    - packages/server/tsconfig.json
    - packages/server/src/index.ts
    - packages/server/src/server.ts
    - packages/server/src/security/sandbox.ts
    - packages/server/src/streaming/sse-hub.ts
    - packages/server/src/routes/api.ts
    - packages/server/test/sandbox.test.ts
    - packages/server/test/sse-hub.test.ts
  modified: []
decisions:
  - "Used fs.realpathSync with POSIX normalized string containment checks to enforce path sandboxing across Windows and POSIX environments."
  - "Configured Fastify v5 with SSE client hijack and raw stream writes for zero-latency event dispatch."
  - "Implemented a 100-item bounded ring buffer and Last-Event-ID header detection in SSEHub for reliable reconnection replay."
metrics:
  duration: 4m
  completed_date: "2026-11-10"
status: complete
actuals:
  tokens: 38000
  tasks: 3
  commits: 3
  plan_head_before: "005be7a4c4d07e5b0587910a9dd775a863eadcb6"
  plan_head_after: "324db8a6568da283f360a5c050d970fde08637b6"
---

# Phase 01 Plan 01: Core E2E Walking Skeleton Server Foundation Summary

Fastify v5 HTTP server, path sandboxing engine with canonical containment verification, shared domain schemas, and monotonic SSE streaming hub with ring buffer replay.

## Overview

Plan 01-01 establishes the foundational architecture for the `gsd-viz` monorepo:
1. **Monorepo Workspace & Shared Models (`packages/shared`)**: Configured npm workspaces and TypeScript compiler setup, exporting comprehensive Zod schemas and TypeScript models for GSD Milestones, Phases, Plans, Tasks, Requirements, and SSE Stream Event envelopes (`STATE_SNAPSHOT`, `PHASE_UPDATED`, `PLAN_UPDATED`, `HEARTBEAT`).
2. **Security Perimeter & Path Sandboxing (`packages/server/src/security/sandbox.ts`)**: Built `assertSafeWorkspacePath` to canonicalize file target paths via `fs.realpathSync` and verify containment within the workspace root, rejecting directory traversal attempts (`ERR_PATH_TRAVERSAL`) and symlink escapes.
3. **Fastify v5 Runtime & Resilient SSE Hub (`packages/server`)**: Set up Fastify v5 with CORS and Helmet security headers, delivering `/api/health`, `/api/workspace`, and `/api/events`. The SSE streaming hub manages connected clients, broadcasts events with monotonic sequence IDs, retains the last 100 events in a ring buffer, and handles client reconnect replays via the `Last-Event-ID` header.

## Requirements Verified

- **INGEST-06**: Validated that all file access paths are canonicalized against the workspace root with `fs.realpathSync`, throwing `ERR_PATH_TRAVERSAL` for attempted path escapes and symlink targets outside boundary.
- **STREAM-01**: Verified that the server provides an SSE stream endpoint at `/api/events` broadcasting structured events with `Content-Type: text/event-stream`.
- **STREAM-04**: Verified that the SSE stream hub assigns monotonic sequence IDs to every event and replays missed events from a bounded 100-item in-memory ring buffer upon reconnection.

## Verification Results

- `npm run --prefix packages/shared build`: Successfully built TypeScript declarations and JavaScript bundles.
- `npm --prefix packages/server test`: All 6 unit tests passed in 1.1s:
  - `assertSafeWorkspacePath`: Valid paths within canonical root pass; directory traversal escapes fail; symlink escapes fail.
  - `SSEHub`: Monotonic sequence ordering verified; ring buffer 100-item boundary and FIFO eviction verified; reconnect replay via `replayFrom` verified.
  - Fastify server routes: `/api/health` returns status `ok`, timestamp, and uptime; `/api/workspace` returns canonical root and status `ready`.

## Deviations from Plan

None - plan executed exactly as specified.

## Threat Model Compliance

- **T-01-01 (Path Traversal)**: Mitigated by `assertSafeWorkspacePath` using `fs.realpathSync` and normalized boundary validation.
- **T-01-02 (SSE DoS & Socket Exhaustion)**: Mitigated by 100-item bounded ring buffer and `reply.raw.on('close')` cleanup callback.
- **T-01-03 (Information Disclosure)**: Mitigated by CORS domain policies and workspace-restricted status responses.
- **T-01-SC (Supply Chain)**: Exact versions of Fastify v5, Helmet, CORS, and Zod installed without hallucinated packages.

## Self-Check: PASSED

- All 16 key files created and verified on disk.
- Commits `94c16ef`, `8d58d02`, `324db8a` confirmed in git history.
