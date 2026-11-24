# Phase 1: Core E2E Walking Skeleton — Context & Decisions

**Phase:** 1
**Mode:** mvp
**Goal:** Deliver a functional vertical slice that parses `.planning` files, serves them via Fastify with SSE streaming, and renders an initial Vite+React 19 UI shell with an XSS-sanitized markdown preview drawer.
**Created:** 2026-11-10

## Decisions Locked

### 1. Workspace & Ingestion Target Configuration
- **Discovery Strategy:** Hybrid path resolution. Defaults to current working directory (`process.cwd()`), with explicit override support via `--dir <path>` CLI flag and `GSD_PROJECT_DIR` environment variable.
- **Path Sandboxing:** Strict canonical root enforcement via `fs.realpathSync`. Any read attempt outside the canonical `workspaceRoot` immediately returns HTTP 403 Forbidden with clear diagnostic logs.
- **File Access Concurrency:** Resilient read-retry backoff algorithm (exponential backoff with jitter up to 3 retries) to gracefully handle Windows `EBUSY`/`EPERM` locks during concurrent LLM file writes.

### 2. Initial UI Shell Layout & Project Overview
- **Shell Structure:** Classic high-density "Sidebar + Content" split:
  - Left navigation rail displaying Milestones and Phases with real-time status badges (planned, in-progress, completed).
  - Top header containing project title, workspace path indicator, and SSE live connection status.
  - Main view area displaying the active Phase dashboard, requirement summary counters, and interactive card grid of plans and tasks.
- **Connection Telemetry:** Pulsing real-time connection badge in top navigation:
  - Green pulsing = Live SSE connection active.
  - Yellow pulsing = Reconnecting with monotonic event replay buffer.
  - Red = Disconnected / server unreachable.

### 3. Markdown Preview Drawer Experience
- **Drawer Interaction:** Slide-over sheet anchored to the right viewport edge (default 50% width, resizable, with full-screen expansion toggle).
- **Navigation & TOC:** Pinned mini Table of Contents (TOC) automatically extracted from markdown headings (`h1`..`h3`) with smooth auto-scroll to document sections.
- **Security & Hygiene:** Zero-compromise HTML sanitization via `DOMPurify` to prevent XSS from raw HTML in markdown, combined with syntax-highlighted code blocks for plan steps and code snippets.
- **View Modes:** Header tabs allowing quick toggles between formatted Rendered Markdown and raw Markdown source.

### 4. Dev Server & Monorepo / Package Structure
- **Monorepo Architecture:** npm/pnpm workspace layout with clear domain separation:
  - `packages/shared`: Common TypeScript interfaces, Zod schemas for parsed GSD artifacts, and event payload types.
  - `packages/server`: Fastify v5 server, path sandboxing, AST parsers, SSE stream manager.
  - `packages/web`: Vite 6 + React 19 SPA, Tailwind CSS v4, Lucide icons, slide-over drawer.
- **Development Workflow:** Concurrent script (`npm run dev`) launching Fastify server on `:3001` and Vite dev server on `:3000` with automated `/api` and `/api/events` proxying.

## Deferred Ideas (Out of Scope for Phase 1)
- 2D DAG graph canvas with React Flow (deferred to Phase 2).
- Kanban swimlanes and PERT/CPM Gantt charts (deferred to Phase 3).
- SQLite sidecar persistence for team annotations (deferred to Phase 7).
- 3D spatial force universe (deferred to Phase 8).
