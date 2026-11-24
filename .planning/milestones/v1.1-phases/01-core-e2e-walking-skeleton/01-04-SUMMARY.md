---
phase: 01-core-e2e-walking-skeleton
plan: 04
subsystem: ui-content-drawer
tags:
  - markdown
  - slide-over-drawer
  - dompurify
  - xss-prevention
  - toc
requires:
  - 01-01
  - 01-02
  - 01-03
provides:
  - Sandboxed document content API (/api/content & /api/file)
  - Slide-Over Markdown Drawer component
  - DOMPurify sanitized markdown renderer
  - Auto-generated Table of Contents (TOC) with smooth scrolling
affects:
  - packages/server/src/routes/content-api.ts
  - packages/web/src/components/drawer/MarkdownDrawer.tsx
  - packages/web/src/components/drawer/MarkdownRenderer.tsx
  - packages/web/src/components/drawer/TableOfContents.tsx
  - packages/web/src/components/drawer/DrawerHeader.tsx
  - packages/web/src/App.tsx
tech-stack:
  added:
    - dompurify
    - marked
    - "@types/dompurify"
  patterns:
    - Sandboxed path verification with assertSafeWorkspacePath and resilient retry
    - Dual-mode slide-over sheet (Rendered Markdown vs Raw Source) with Esc shortcut
    - Client-side DOMPurify HTML sanitization for strict zero XSS risk (STRIDE T-01-08)
    - Heading anchor extraction (h1..h3) for table of contents jump-links
key-files:
  created:
    - packages/server/src/routes/content-api.ts
    - packages/server/test/content-api.test.ts
    - packages/web/src/components/drawer/markdown-utils.ts
    - packages/web/src/components/drawer/MarkdownRenderer.tsx
    - packages/web/src/components/drawer/TableOfContents.tsx
    - packages/web/src/components/drawer/DrawerHeader.tsx
    - packages/web/src/components/drawer/MarkdownDrawer.tsx
    - packages/web/test/markdown.test.ts
  modified:
    - packages/server/src/server.ts
    - packages/web/package.json
    - packages/web/src/App.tsx
    - packages/web/src/components/layout/Sidebar.tsx
    - packages/web/src/components/dashboard/PhaseDashboard.tsx
    - packages/web/src/components/dashboard/PlanCard.tsx
decisions:
  - Serve file content via sandboxed /api/content and alias /api/file with assertSafeWorkspacePath boundary validation and readFileWithRetry for Windows lock resilience
  - Sanitize all rendered HTML using DOMPurify with strict HTML profiles prior to DOM injection (STRIDE T-01-08)
  - Generate automatic Table of Contents for headings (h1..h3) with slugified anchor links and smooth scrolling
  - Provide dual view modes (Rendered Markdown vs Raw Source) plus full-screen expansion toggle and quick clipboard copy
metrics:
  duration: 8m
  completed_date: "2026-11-10T05:09:00+08:00"
status: complete
actuals:
  tokens: 42000
  tasks: 3
  commits: 3
---

# Phase 01 Plan 04: Slide-Over Markdown Preview Drawer Summary

Delivered the slide-over markdown preview drawer with `DOMPurify` HTML sanitization, syntax-highlighted code blocks, mini Table of Contents navigation, and raw/rendered markdown toggles.

## Key Accomplishments

1. **Sandboxed Document Content API (`packages/server/src/routes/content-api.ts`)**:
   - Implemented `GET /api/content` and `GET /api/file` with path query parameter.
   - Enforced strict canonical containment checks inside `workspaceRoot` with `assertSafeWorkspacePath`, blocking traversal attempts (`../../`) with HTTP 403 Forbidden.
   - Handled non-existent files with HTTP 404 and missing path queries with HTTP 400.
   - Utilized `readFileWithRetry` to prevent Windows file locking issues.

2. **DOMPurify Sanitization & Markdown Utilities (`packages/web/src/components/drawer/`)**:
   - Integrated `dompurify` and `marked` with GFM table, blockquote, checklist, and code-block formatting.
   - Sanitized all HTML output with `DOMPurify.sanitize` using strict HTML profiles, neutralizing `<script>`, `onerror=`, and `javascript:` injection vectors (STRIDE T-01-08).
   - Extracted `h1..h3` headings into structured TOC items with slugified anchor identifiers.

3. **Slide-Over Sheet & UI Navigation**:
   - Implemented `MarkdownDrawer` anchoring to the right viewport edge with smooth transition animation.
   - Implemented `DrawerHeader` with Rendered vs Raw view toggles, full-screen expansion toggle, clipboard copy button, and `Esc` key shortcut listener.
   - Implemented `TableOfContents` mini-rail providing one-click jump navigation to document sections.
   - Wired phase list items in `Sidebar`, phase spec buttons in `PhaseDashboard`, and plan card spec/task buttons to trigger `openDocument(path)` seamlessly.

## Verification

- **Backend tests:** 21 unit tests passing across 6 test suites including path traversal rejection and file content retrieval.
- **Frontend tests:** 7 unit tests passing across 2 test suites covering TOC extraction, DOMPurify XSS neutralization, and store mutations.
- **Production builds:** `npm run build` succeeds cleanly for all packages (`@gsd-viz/shared`, `@gsd-viz/server`, `@gsd-viz/web`).

## Self-Check: PASSED
- [x] All 3 tasks executed and committed individually
- [x] Requirement UI-04 satisfied
- [x] DOMPurify XSS mitigation verified
