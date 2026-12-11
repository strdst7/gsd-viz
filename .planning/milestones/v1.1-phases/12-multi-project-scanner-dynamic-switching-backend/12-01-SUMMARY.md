---
phase: 12-multi-project-scanner-dynamic-switching-backend
plan: 01
subsystem: server-discovery
tags: [multi-project, directory-scanner, metadata-parser, fastify, zod]
requires: []
provides: [DiscoveredProject, ProjectScanResult, scanWorkspaceRoots, extractProjectSummary]
affects: [packages/shared, packages/server]
tech-stack:
  added: []
  patterns: [streaming-regex-metadata-extraction, bounded-recursive-directory-traversal, symlink-cycle-detection]
key-files:
  created:
    - packages/shared/src/types/project-hub.ts
    - packages/server/src/services/project-scanner.ts
    - packages/server/test/project-scanner.test.ts
  modified:
    - packages/shared/src/types.ts
decisions:
  - "Used fast line/regex matching on PROJECT.md and STATE.md instead of unified AST parsing to achieve sub-millisecond per-workspace metadata extraction."
  - "Configured strict traversal bounds (maxDepth: 3 default, hard cap at 5) and canonical path tracking to eliminate runaway recursion and symlink loop vulnerabilities (T-12-01, T-12-02)."
  - "Auto-pruned scanning inside discovered projects: once a .planning directory is found, the scanner does not search its internal children, treating it as an atomic project root."
status: complete
metrics:
  duration: 4m 30s
  completed_date: "2026-11-11"
actuals:
  tokens: 38000
  tasks: 3
  commits: 3
---

# Phase 12 Plan 01: Multi-Project Scanner & Lightweight Metadata Extraction Summary

Fast asynchronous recursive directory scanner and regex-based metadata parser discovering GSD project workspaces across local storage directories (HUB-01, HUB-02).

## What Was Done

1. **Shared Schemas and TypeScript Types (`packages/shared/src/types/project-hub.ts`)**:
   - Defined `DiscoveredProjectSchema`, `ProjectProgressSchema`, `ProjectScanResultSchema`, `ProjectSwitchRequestSchema`, and `ProjectSwitchResultSchema`.
   - Exported strongly typed contracts for discovered projects, progress telemetry (phases, plans, percentages), and switch requests.
   - Re-exported all types through `packages/shared/src/types.ts` and `packages/shared/src/index.ts`.

2. **Fast Metadata Extraction and Directory Scanner Service (`packages/server/src/services/project-scanner.ts`)**:
   - Implemented `extractProjectSummary(workspacePath: string)`:
     - Extracts project name, core value, milestone, status, active phase, and progress metrics from `PROJECT.md` and `STATE.md`.
     - Operates via non-backtracking linear regexes without invoking heavy AST parser engines.
     - Derives URL-safe base64 project IDs from canonical workspace paths.
   - Implemented `scanWorkspaceRoots(rootDir: string, options)`:
     - Recursively traverses root directory trees with bounded depth (`maxDepth` 3 by default, clamped between 1 and 5).
     - Prunes heavy and system folders: `node_modules`, `.git`, `.cache`, `dist`, `build`, `.turbo`, `.next`, `.nuxt`, `coverage`, `.vscode`, `.idea`, `target`, `vendor`, `.gsd-viz`.
     - Detects workspaces containing `.planning/` directories, summarizes them, and stops descending into their children.
     - Detects and prevents circular symlink loops using realpath set tracking (Mitigation T-12-02).

3. **Automated Unit & Integration Test Suite (`packages/server/test/project-scanner.test.ts`)**:
   - Tested standard `PROJECT.md` and `STATE.md` parsing with full schema validation.
   - Tested graceful fallbacks for missing/empty files.
   - Tested alternative markdown formats (body text, bold headings, slash progress formats).
   - Tested recursive directory scanning with depth limits, nested project discovery, and exclusion of ignored directories (`node_modules`, `.git`).
   - Tested security mitigations (maxDepth clamp, symlink cycle handling, invalid directory errors).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Body text parsing for alternative STATE.md formats**
- **Found during:** Task 3 test execution
- **Issue:** Regex for `Current milestone` body text and bare phase number formatting (`Phase: 4`) needed to support both bold/plain labels and prefix "Phase " when only number was present.
- **Fix:** Enhanced regex in `packages/server/src/services/project-scanner.ts` to match `## Current Milestone`, `**Current milestone:**`, and normalized phase string formatting.
- **Files modified:** `packages/server/src/services/project-scanner.ts`
- **Commit:** `b26bc45`

## Threat Surface Scan

| Flag | File | Description |
|------|------|-------------|
| T-12-01 | `packages/server/src/services/project-scanner.ts` | Bounded recursion depth (clamped <= 5) and error catching for unreadable folders. |
| T-12-02 | `packages/server/src/services/project-scanner.ts` | Canonical realpath set tracking preventing infinite symlink loops. |
| T-12-03 | `packages/server/src/services/project-scanner.ts` | Linear regex patterns without nested quantifiers to prevent ReDoS. |

## Verification Results

- `npm --prefix packages/shared run build`: PASSED (Clean compilation)
- `npm test --prefix packages/server -- test/project-scanner.test.ts`: PASSED (9/9 tests pass)
- `npm test --prefix packages/server`: PASSED (104/104 tests pass across entire suite)
- `npm run build`: PASSED (All workspaces built cleanly)

## Self-Check: PASSED
- `packages/shared/src/types/project-hub.ts`: FOUND
- `packages/server/src/services/project-scanner.ts`: FOUND
- `packages/server/test/project-scanner.test.ts`: FOUND
- Commits `189a0a6`, `1467c7d`, `b26bc45`: FOUND in git log
