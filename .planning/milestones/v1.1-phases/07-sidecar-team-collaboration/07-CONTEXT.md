# Phase 7: Sidecar Team Collaboration — Context & Decisions

**Phase:** 7
**Mode:** mvp
**Goal:** Provide non-destructive team collaboration, annotations, and threaded comments persisted in a sidecar SQLite database with resilient 4-tier AST anchors.
**Requirements:** COLLAB-01, COLLAB-02, COLLAB-03
**Created:** 2026-11-10

## Decisions Locked

### 1. Sidecar SQLite Database (`node:sqlite` in `packages/server`)
- **Engine Selection:** Native Node.js `node:sqlite` (built into Node.js 22+) using WAL (Write-Ahead Logging) mode. Zero native C++ compilation (`node-gyp`) required, guaranteeing seamless Docker and Windows support.
- **Database Location:** Local sidecar directory outside `.planning/` files (e.g. `.gsd-viz/collaboration.sqlite` or configured via `COLLAB_DB_PATH`).
- **Schema Design:**
  - `comments`: id, entity_type (plan, task, requirement, doc), entity_id, author, avatar, content, created_at, updated_at, parent_id (threaded replies).
  - `annotations`: id, file_path, anchor_type, anchor_target, anchor_offset, text, author, created_at.
  - `mentions`: id, comment_id, username, acknowledged (boolean).
  - `custom_coordinates`: node_id, view_type, x, y, updated_at.

### 2. 4-Tier AST Anchor Cascade (COLLAB-02)
- To ensure comments and annotations survive markdown edits by LLM agent runs without drifting or becoming unattached, resolve anchors in order:
  1. **Tier 1 (Exact AST Node ID):** Matches explicit frontmatter ID or canonical task hash.
  2. **Tier 2 (Heading Anchor):** Matches markdown section heading slug (`h1..h4`).
  3. **Tier 3 (Context Fingerprint):** Normalized 32-character fuzzy hash of surrounding paragraph text.
  4. **Tier 4 (Line Number Fallback):** Document line index with a visual "re-anchored" pill indicator.

### 3. Zero-Mutation Guarantee (COLLAB-03)
- Under no circumstances does the collaboration engine write to, format, or alter `.planning/` markdown files. All collaborative state lives strictly in the sidecar SQLite database and is served via REST API and SSE broadcasts.

### 4. UI Collaboration Layer (`packages/web`)
- **Comment Threads in Slide-Over Drawer:** Markdown preview drawer includes a collapsible "Comments & Annotations" panel alongside document sections.
- **Inline Annotation Highlights:** Text selected in the markdown preview can be highlighted with attached comments.
- **Teammate Mentions:** `@username` autocomplete pill with visual avatar indicators.
- **Node Comment Badges:** Plan cards and graph nodes display comment count bubbles.
