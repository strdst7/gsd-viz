---
phase: 09-containerization-hardening-security-sandbox
plan: 01
subsystem: server-security
tags:
  - fastify-static
  - spa-fallback
  - secret-scrubbing
  - helmet-csp
  - deploy-01
status: complete
requires: []
provides:
  - production-static-serving
  - spa-fallback-routing
  - secret-scrubber-filter
  - hardened-csp-policy
affects:
  - packages/server/src/server.ts
  - packages/server/src/routes/content-api.ts
tech-stack:
  added:
    - "@fastify/static@^10.1.10"
  patterns:
    - Static file serving with index.html SPA wildcard fallback
    - Regex pattern masking pipeline for credentials & API tokens
    - Production Content-Security-Policy with Fastify Helmet
key-files:
  created:
    - packages/server/src/security/secret-scrubber.ts
    - packages/server/src/security/csp.ts
    - packages/server/test/production-serving-security.test.ts
  modified:
    - packages/server/package.json
    - packages/server/src/server.ts
    - packages/server/src/routes/content-api.ts
decisions:
  - "Configured @fastify/static to serve packages/web/dist when NODE_ENV === 'production' or when staticClientPath is supplied."
  - "Added SPA fallback routing in setNotFoundHandler rewriting unmatched non-API / non-SSE GET requests to index.html."
  - "Implemented regex-based secret scrubber masking AWS keys, GitHub tokens, OpenAI keys, private keys, and sensitive variable assignments to [REDACTED_SECRET]."
  - "Integrated scrubSecrets into content-api.ts for both /api/content and /api/file endpoints."
  - "Configured production CSP directives in Helmet permitting Web Workers (worker-src: 'self' blob:) and SSE (connect-src: 'self' ws: wss:) without breaking WebGL or styles."
metrics:
  tasks: 3
  duration_ms: 180000
  completed_date: "2026-11-10"
actuals:
  tokens: 42000
  tasks: 3
  commits: 3
  plan_head_before: e3b63578768a417dd0bc619f727c9b8849b3cbb6
  plan_head_after: db11dc3184b2c159049444efcfa65cfae3dbfb3f
---

# Phase 09 Plan 01: Production Static Serving, Secret Scrubbing, and Hardened CSP Summary

Unified production serving in `@gsd-viz/server` using `@fastify/static` with client SPA history fallback, secret scrubbing filter for content APIs, and hardened Content Security Policy (CSP) security headers fulfilling DEPLOY-01.

## What Was Built

1. **Production Static Serving & SPA Fallback Handler:**
   - Installed `@fastify/static` in `@gsd-viz/server`.
   - Registered static serving from `packages/web/dist` in `packages/server/src/server.ts` when running in production mode or when configured via `options.staticClientPath` / `options.enableStaticServe`.
   - Configured `setNotFoundHandler` to catch client SPA navigation routes (e.g., `/milestones/1`, `/phases/2`) and rewrite them to `index.html` while preserving 404 JSON responses for `/api/*` and `/events` endpoints.

2. **Secret Scrubbing Filter (`packages/server/src/security/secret-scrubber.ts`):**
   - Created `scrubSecrets(content: string): string` with regex patterns matching AWS access keys (`AKIA...`), GitHub personal access tokens (`ghp_...`), OpenAI API keys (`sk-...`), private key blocks (`-----BEGIN ... PRIVATE KEY-----`), bearer tokens (`Bearer ...`), and quoted sensitive assignments (`password = "..."`, `api_key: "..."`, `token: '...'`).
   - Integrated `scrubSecrets` in `packages/server/src/routes/content-api.ts` before returning payload responses for `/api/content` and `/api/file`.

3. **Production Content Security Policy & Security Headers (`packages/server/src/security/csp.ts`):**
   - Defined `PRODUCTION_CSP_DIRECTIVES` tailored for GSD-Viz:
     - `default-src: ["'self'"]`
     - `script-src: ["'self'", "'unsafe-inline'"]` (Vite client scripts)
     - `style-src: ["'self'", "'unsafe-inline'"]` (Tailwind dynamic styling)
     - `connect-src: ["'self'", "ws:", "wss:"]` (SSE streams and WebSockets)
     - `img-src: ["'self'", "data:", "blob:"]` (canvas previews, SVG icons)
     - `worker-src: ["'self'", "blob:"]` (3D physics Web Workers)
   - Configured `@fastify/helmet` to apply CSP directives alongside `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`.

4. **Automated Unit & Integration Tests (`packages/server/test/production-serving-security.test.ts`):**
   - End-to-end tests validating static asset resolution and SPA route fallback to `index.html`.
   - Secret scrubbing tests verifying credentials masking in markdown content delivered via `/api/content` and `/api/file`.
   - Production header tests verifying CSP and OWASP security headers.

## Commits

- `69be2b5`: feat(security): production static serving and SPA fallback handler
- `49e7df7`: feat(security): implement secret scrubbing filter and content sanitization
- `db11dc3`: feat(security): configure production CSP directives and OWASP headers

## Deviations from Plan

### Auto-fixed Issues
**1. [Rule 1 - Bug] Secret key variant regex support**
- **Found during:** Task 2 verification test
- **Issue:** Regex pattern `(?:api[_-]?key|secret|password|token)` didn't match `secret_key = "..."` without optional key suffix.
- **Fix:** Updated regex to `(?:api[_-]?key|secret(?:[_-]?key)?|password|token)`.
- **Files modified:** `packages/server/src/security/secret-scrubber.ts`
- **Commit:** `49e7df7`

## Self-Check: PASSED
- `packages/server/src/security/secret-scrubber.ts`: FOUND
- `packages/server/src/security/csp.ts`: FOUND
- `packages/server/test/production-serving-security.test.ts`: FOUND
- Commits `69be2b5`, `49e7df7`, `db11dc3`: FOUND in git log
