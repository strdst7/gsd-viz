# Phase 12 — Validation Strategy: Multi-Project Scanner & Dynamic Switching Backend

## Overview
Phase 12 equips the Fastify server with recursive workspace scanning (`HUB-01`), metadata extraction (`HUB-02`), and dynamic active project switching without restarts (`HUB-03`). This document defines the automated verification tests and commands.

---

## Requirements to Verification Matrix

| Requirement | Description | Test Type | Automated Verification Command |
|---|---|---|---|
| **HUB-01** | Recursive directory scanning discovering valid `.planning/` project workspaces | Integration / Unit | `node --import tsx --test packages/server/test/project-scanner.test.ts` |
| **HUB-02** | Metadata extraction from `PROJECT.md` & `STATE.md` without heavy AST overhead | Unit / Regex | `node --import tsx --test packages/server/test/project-scanner.test.ts` |
| **HUB-03** | Dynamic active-project switching, chokidar watcher hot-rebinding, and SSE broadcast | Integration | `node --import tsx --test packages/server/test/workspace-switching.test.ts` |

---

## Validation Architecture
- Test files:
  - `packages/server/test/project-scanner.test.ts`: Tests `scanWorkspaceRoots`, depth limiting, exclusion list, and metadata parsing on mock directories.
  - `packages/server/test/workspace-switching.test.ts`: Tests `WorkspaceManager.switchWorkspace`, route responses from `GET /api/projects/scan`, `GET /api/projects/current`, `POST /api/projects/active`, and SSE broadcast events.
- Workspace test command:
  - `npm --prefix packages/server test`
