# Phase 9: Containerization, Hardening & Security Sandbox — Context & Decisions

**Phase:** 9
**Mode:** mvp
**Goal:** Package the complete application into a hardened, production-ready multi-stage Docker container with read-only `.planning/` host mounts, security policies, and robust volume persistence.
**Requirements:** DEPLOY-01, DEPLOY-02, DEPLOY-03
**Created:** 2026-11-10

## Decisions Locked

### 1. Multi-Stage Dockerfile (DEPLOY-01)
- **Base Image:** `node:22-bookworm-slim` for standard `glibc` compatibility and native `node:sqlite` execution without Alpine `musl` quirks.
- **Stage 1 (deps):** Installs package dependencies using root and workspace `package.json` with npm ci / cache mounts.
- **Stage 2 (builder):** Compiles TypeScript packages (`packages/shared`, `packages/server`) and bundles client SPA with Vite (`packages/web`).
- **Stage 3 (runner):** Minimal runtime container. Copies production output (`packages/server/dist`, `packages/web/dist`, node_modules).
- **Security Hardening:**
  - Non-root user execution (`USER node`).
  - Drops unnecessary Linux capabilities.
  - Exposes port 3001 (Fastify serves API, SSE, and static web bundle in production mode).

### 2. Docker Compose & Mount Security (DEPLOY-02, DEPLOY-03)
- **`docker-compose.yml` Configuration:**
  - Service: `gsd-viz`.
  - Ports: `3000:3001` (mapped to host 3000 for standard access).
  - Volume 1: Mounts host repository or `.planning/` folder with explicit read-only mode (`:ro`) — enforces the Non-Destructive Source of Truth contract.
  - Volume 2: Persistent named volume (e.g. `gsd_viz_data:/app/.gsd-viz`) preserving the sidecar SQLite database (comments, mentions, coordinates) across container restarts.
  - Environment: `NODE_ENV=production`, `PORT=3001`, `WORKSPACE_ROOT=/workspace`.
- **Healthcheck:** Configured in `docker-compose.yml` checking `GET /api/health` via `curl` / `node` with 30s interval.

### 3. Production Serving & Secret Scrubbing
- Fastify server serves the compiled Vite frontend statically via `@fastify/static` in production when `NODE_ENV=production`, simplifying deployment into a single self-contained port.
- CSP and security headers hardened for production containerization.
