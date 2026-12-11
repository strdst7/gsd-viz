# Phase 09 Plan 03: Docker Compose, Read-Only Mounts & Volume Persistence Summary

**One-liner:** Production `docker-compose.yml` with strict read-only host workspace mounting (`:ro`), persistent sidecar SQLite volume (`gsd_viz_data`), container file watcher polling and manual refresh endpoint (`POST /api/refresh`), and end-to-end configuration tests.

## Frontmatter
- **Phase:** 09-containerization-hardening-security-sandbox
- **Plan:** 03
- **Subsystem:** containerization-deployment
- **Tags:** `docker-compose`, `persistence`, `read-only-mount`, `polling-watcher`, `sidecar-db`, `DEPLOY-02`, `DEPLOY-03`
- **Requires:** 09-01, 09-02
- **Provides:** Single-command production container deployment (`docker compose up`) with guaranteed zero-mutation safety and persistent team collaboration state
- **Affects:** Container deployment, filesystem event sync, collaboration storage
- **Status:** complete

## Key Files Created / Modified
- `docker-compose.yml`: Compose service definition with `${WORKSPACE_PATH:-.}:/workspace:ro`, persistent named volume `gsd_viz_data:/app/.gsd-viz`, `security_opt: ["no-new-privileges:true"]`, and healthcheck on `/api/health`.
- `docker-compose.override.example.yml`: Example template for port overrides and custom external workspace path mounting.
- `packages/server/src/watcher/planning-watcher.ts`: Added support for `CHOKIDAR_USEPOLLING` and `CHOKIDAR_INTERVAL` environment variables plus `triggerRefresh()` method.
- `packages/server/src/routes/api.ts`: Added `POST /api/refresh` endpoint to trigger manual workspace rescan and SSE sync.
- `packages/server/src/collab/index.ts`: Added support for `GSD_DATA_DIR` and `DB_PATH` environment variables to direct sidecar SQLite writes to `/app/.gsd-viz`.
- `test/docker-compose-config.test.ts`: Automated test suite asserting `:ro` mount flag, `gsd_viz_data` named volume, healthcheck, security options, and README documentation.
- `README.md`: Comprehensive deployment documentation covering Docker Compose quickstart, external project mounting, security guarantees, and manual refresh API.
- `package.json`: Configured `"type": "module"` and `test:compose` script.

## Tasks Completed
1. **Tracer: docker-compose.yml with read-only mount, persistent volume, and healthcheck** (`5a279ad`): Created `docker-compose.yml` with `:ro` workspace volume, named SQLite volume, port 3000 mapping, and `docker-compose.override.example.yml`.
2. **Container file watcher adaptation and manual refresh trigger endpoint** (`cb824a3`): Added polling options (`CHOKIDAR_USEPOLLING`), `PlanningWatcher.triggerRefresh()`, `POST /api/refresh`, and `GSD_DATA_DIR` support.
3. **Docker compose configuration validation tests and deployment documentation** (`4a263f8`): Implemented automated validation test suite in `test/docker-compose-config.test.ts` and created root `README.md` deployment guide.

## Decisions Made
- Enforced strict `:ro` flag on `${WORKSPACE_PATH:-.}:/workspace:ro` to guarantee the Zero-Mutation Source of Truth invariant across all container runs.
- Mapped SQLite sidecar database to dedicated named volume `gsd_viz_data` mounted at `/app/.gsd-viz` (configured via `GSD_DATA_DIR`), ensuring comments, annotations, and custom coordinates persist across container restarts while never writing to the read-only workspace.
- Added `CHOKIDAR_USEPOLLING` and `POST /api/refresh` to solve filesystem event drop issues common across virtualized container bind mounts on macOS and Windows hosts.

## Verification
- `node --test test/docker-compose-config.test.ts`: All 6 assertions passed (YAML validity, `:ro` enforcement, named volume persistence, `no-new-privileges`, healthcheck, README documentation).
- `npm --prefix packages/server test`: All 95 server tests passed cleanly.
- `npm test`: Monorepo test suite (181 tests across 41 suites) passed with 0 failures.

## Self-Check: PASSED
