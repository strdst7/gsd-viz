---
phase: 07-sidecar-team-collaboration
plan: 01
subsystem: collab-storage
tags: [sqlite, node-sqlite, wal, zero-mutation, collaboration]
dependency_graph:
  requires: []
  provides: [COLLAB-01, COLLAB-03]
  affects: [packages/shared, packages/server]
tech_stack:
  added: [node:sqlite]
  patterns: [Repository pattern, WAL mode pragma, Transactions, Cascade deletes, Zero-mutation isolation assertion]
key_files:
  created:
    - packages/server/src/collab/schema.ts
    - packages/server/src/collab/db.ts
    - packages/server/src/collab/index.ts
    - packages/server/test/collab-db.test.ts
  modified:
    - packages/shared/src/types.ts
    - packages/server/src/server.ts
    - .gitignore
decisions:
  - "Use Node.js 22 built-in node:sqlite (DatabaseSync) in WAL mode to eliminate external binary compilation dependencies"
  - "House sidecar SQLite database in <workspaceRoot>/.gsd-viz/collaboration.sqlite and reject any path resolving to .planning/ for zero-mutation guarantee"
  - "Extract @username mentions in comments via regex and automatically persist mentions inside SQLite transaction"
metrics:
  duration: 10m
  completed_date: "2026-11-10"
status: complete
actuals:
  tokens: 42000
  tasks: 3
  commits: 1
---

# Phase 7 Plan 01: Sidecar SQLite Database Foundation Summary

## One-liner
Native `node:sqlite` WAL sidecar database engine with zero `.planning/` mutation guarantee, schema migrations, and threaded comments/mentions/annotations/coordinates repository.

## Overview
Implemented Plan 07-01 providing persistent out-of-band collaboration storage outside `.planning/` markdown files. Utilizing Node 22 native `node:sqlite` (`DatabaseSync`) with Write-Ahead Logging (WAL) and foreign key enforcement, the server handles threaded comments, AST annotations, `@username` mention triggers, and custom diagram layout coordinates without external binary dependencies.

## Key Changes
1. **Shared Schemas (`packages/shared/src/types.ts`)**:
   - `CommentSchema`, `CreateCommentInputSchema` (UUID, entity type, author, avatar, parent-child threaded replies).
   - `AnnotationSchema`, `CreateAnnotationInputSchema` (file path, 4-tier anchor type, anchor target, offset, text).
   - `MentionSchema`, `MentionWithCommentSchema` (mention tracking with acknowledgment status).
   - `CustomCoordinateSchema` (node ID, view type: `2d_dag` | `kanban` | `3d_space`, X/Y positions).
2. **Database & Migrations (`packages/server/src/collab/`)**:
   - `schema.ts`: SQLite DDL migrations enabling WAL mode, foreign keys, cascading deletions, and query indexes.
   - `db.ts`: `CollabDatabase` class using `DatabaseSync`. Enforces zero-mutation security check rejecting any `.planning/` path. Prepared statements for comments, mentions, annotations, and coordinates.
   - `index.ts`: Exposes `initCollabDatabase` factory resolving to `.gsd-viz/collaboration.sqlite`.
3. **Server Lifecycle (`packages/server/src/server.ts`)**:
   - Integrated `CollabDatabase` initialization and clean `onClose` hook executing `PRAGMA optimize` and closing the DB connection.
4. **Verification Test Suite (`packages/server/test/collab-db.test.ts`)**:
   - 8 comprehensive tests covering `:memory:` and file-based WAL modes, zero-mutation `.planning/` path rejection, parent-child comment cascading deletes, `@username` regex mention extraction and acknowledgment, annotation CRUD, coordinate upsert, and DB stats.

## Deviations from Plan
- **None - plan executed exactly as written.**

## Verification Results
- `npm run build --prefix packages/shared`: Compiled successfully.
- `npm run build --prefix packages/server`: Compiled successfully.
- `node --import tsx --test packages/server/test/collab-db.test.ts`: 8/8 tests passed.
- Full server test suite: 66/66 tests passed.

## Self-Check: PASSED
- `packages/shared/src/types.ts`: FOUND
- `packages/server/src/collab/db.ts`: FOUND
- `packages/server/src/collab/schema.ts`: FOUND
- `packages/server/src/collab/index.ts`: FOUND
- `packages/server/test/collab-db.test.ts`: FOUND
- Commit `5d7fccc`: FOUND
