---
phase: 01-core-e2e-walking-skeleton
plan: 02
subsystem: parser
tags:
  - ast
  - markdown
  - retry-backoff
  - fastify
  - zod
dependency_graph:
  requires:
    - 01-01
  provides:
    - unified AST parser engine for ROADMAP, PLAN, STATE, and REQUIREMENTS
    - resilient file reader with exponential retry backoff
    - project snapshot API endpoints (/api/project, /api/project/summary, /api/phases/:number)
  affects:
    - 01-03
    - 01-04
    - 02-01
tech_stack:
  added:
    - unified
    - remark-parse
    - remark-gfm
    - gray-matter
    - yaml
  patterns:
    - Resilient file reading with exponential backoff and jitter for Windows EBUSY/EPERM lock contention
    - Markdown AST traversal with remark and schema validation via Zod
    - Multi-document aggregation into strongly typed ProjectSnapshot domain model
key_files:
  created:
    - packages/server/src/parser/retry.ts
    - packages/server/src/parser/frontmatter.ts
    - packages/server/src/parser/roadmap.ts
    - packages/server/src/parser/plan.ts
    - packages/server/src/parser/state.ts
    - packages/server/src/parser/requirements.ts
    - packages/server/src/parser/engine.ts
    - packages/server/src/routes/parser-api.ts
    - packages/server/test/retry.test.ts
    - packages/server/test/roadmap-plan.test.ts
    - packages/server/test/parser.test.ts
  modified:
    - packages/server/package.json
    - packages/server/src/server.ts
decisions:
  - "Handled Windows file lock contention (EBUSY/EPERM/EAGAIN) with exponential retry backoff (15ms * 3^n + jitter) up to 3 attempts."
  - "Used unified + remark-parse + remark-gfm for AST traversal across markdown planning documents with regex fallbacks for robust frontmatter salvage."
  - "Aggregated ROADMAP, PLAN, STATE, and REQUIREMENTS into a strongly typed ProjectSnapshot validated against Zod schemas from packages/shared."
metrics:
  duration: 8m
  completed_date: "2026-11-10"
status: complete
actuals:
  tokens: 42000
  tasks: 3
  commits: 3
---

# Phase 1 Plan 02: AST Parsers & Resilient File Reader Summary

Robust AST parser engine for GSD planning files (`ROADMAP.md`, `PLAN.md`, `STATE.md`, `REQUIREMENTS.md`) with exponential retry backoff for Windows `EBUSY`/`EPERM` file lock contention, grey-matter/regex frontmatter extraction, and Fastify REST endpoints.

## What Was Built

1. **Resilient File Reader with Exponential Backoff (`packages/server/src/parser/retry.ts`)**:
   - Catches Windows lock errors (`EBUSY`, `EPERM`, `EAGAIN`).
   - Implements exponential backoff (`15ms * 3^n`) with random jitter up to 3 retries before failing.
   - Fulfilled requirement **INGEST-05**.

2. **Frontmatter Parser with Fallback (`packages/server/src/parser/frontmatter.ts`)**:
   - Uses `gray-matter` for standard YAML delimiter parsing.
   - Implements regex and `yaml` package fallback to gracefully parse corrupted or trailing markdown noise.

3. **AST Parsers for ROADMAP.md and PLAN.md (`roadmap.ts`, `plan.ts`)**:
   - `parseRoadmap`: Walks Markdown AST to extract project title, overview, phases checklist with completion status, goals, and requirement mappings (**INGEST-01**).
   - `parsePlan`: Extracts frontmatter metadata (`wave`, `depends_on`, `requirements`, `files_modified`) and parses `<task>` XML blocks (name, type, files, action, verify, done) or markdown checklist items (**INGEST-02**).

4. **AST Parsers for STATE.md and REQUIREMENTS.md (`state.ts`, `requirements.ts`)**:
   - `parseState`: Ingests dual-source metrics (YAML frontmatter progress vs. markdown sections `Current Position`, `Decisions`, `Blockers`) (**INGEST-03**).
   - `parseRequirements`: Parses atomic requirement items (`INGEST-01`), descriptions, categories, and merges the Traceability status matrix (**INGEST-04**).

5. **Unified Planning Parser Engine & REST API (`engine.ts`, `parser-api.ts`)**:
   - `PlanningParserEngine`: Coordinates concurrent file reads using `readFileWithRetry` within the path sandbox, aggregates all planning documents into a typed `ProjectSnapshot`, and validates against Zod schemas from `@gsd-viz/shared`.
   - Fastify routes registered at `GET /api/project`, `GET /api/project/summary`, and `GET /api/phases/:number`.

## Deviations from Plan

### Auto-fixed Issues
- **[Rule 1 - Bug] Text normalization in remark AST extraction**:
  - Remark text extraction strips markdown bold markers `**` in AST children. Adjusted regular expressions in `roadmap.ts` and `requirements.ts` to cleanly match both formatted and AST-extracted plain-text headings/items.

## Verification Results

- All 17 automated unit tests passed cleanly across 5 test suites:
  - `retry.test.ts`: Clean reads, simulated EBUSY/EPERM retries, persistent lock failure timeout, frontmatter fallback.
  - `roadmap-plan.test.ts`: ROADMAP extraction of phases, milestones, goals, and PLAN task blocks.
  - `parser.test.ts`: STATE dual-source parsing, REQUIREMENTS traceability, and aggregate workspace parsing.
  - `sandbox.test.ts` & `sse-hub.test.ts`: Path traversal blocks and monotonic SSE event streaming.
- Fastify server successfully returns validated project snapshot JSON at `GET /api/project`.
- TypeScript builds cleanly with `npm run build`.

## Self-Check: PASSED
- `packages/server/src/parser/retry.ts`: FOUND
- `packages/server/src/parser/frontmatter.ts`: FOUND
- `packages/server/src/parser/roadmap.ts`: FOUND
- `packages/server/src/parser/plan.ts`: FOUND
- `packages/server/src/parser/state.ts`: FOUND
- `packages/server/src/parser/requirements.ts`: FOUND
- `packages/server/src/parser/engine.ts`: FOUND
- `packages/server/src/routes/parser-api.ts`: FOUND
- Commits verified: `35d0480`, `b05ad62`, `ddbfac3`.
