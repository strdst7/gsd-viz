# Phase 09 Plan 02: Multi-Stage Dockerfile & Container Hardening Summary

**One-liner:** Multi-stage `Dockerfile` (`deps` -> `builder` -> `runner`) based on `node:22-bookworm-slim` with unprivileged `USER node` execution, healthcheck probes, and structural automated test suite.

## Frontmatter
- **Phase:** 09-containerization-hardening-security-sandbox
- **Plan:** 02
- **Subsystem:** containerization
- **Tags:** `docker`, `container`, `multi-stage`, `security-hardening`, `non-root`, `DEPLOY-01`
- **Requires:** 09-01
- **Provides:** Hardened Docker container image definition and build automation
- **Affects:** Deployment workflows, container sandboxing
- **Status:** complete

## Key Files Created / Modified
- `Dockerfile`: Multi-stage build definition (`deps`, `builder`, `runner`) on `node:22-bookworm-slim`, dropped to `USER node` with `EXPOSE 3001` and `HEALTHCHECK`.
- `.dockerignore`: Filter rules excluding `node_modules`, `.git`, `.planning`, credentials, databases, and build outputs.
- `package.json`: Added `docker:build` script for local image building.
- `packages/server/test/dockerfile-audit.test.ts`: Automated test suite asserting Dockerfile AST structure, non-root user enforcement, healthcheck, and `.dockerignore` patterns.

## Tasks Completed
1. **Tracer: Base Dockerfile multi-stage definition and .dockerignore** (`000b00c`): Created `.dockerignore` and multi-stage `Dockerfile` base skeleton.
2. **Runtime security hardening, non-root execution, and entrypoint** (`a8bb5b7`): Configured `USER node`, `HEALTHCHECK` with curl/fetch fallback, `/app` and `/workspace` ownership, and `docker:build` script.
3. **Automated Dockerfile syntax and linting test suite** (`ec4f18b`): Created comprehensive tests verifying all DEPLOY-01 container requirements.

## Decisions Made
- Used `node:22-bookworm-slim` for standard glibc compatibility and native `node:sqlite` execution without Alpine musl compilation dependencies.
- Created `/app/.gsd-viz` and `/workspace` upfront with `chown -R node:node /app /workspace` to allow persistence mounts without root privilege escalation.
- Hardened container execution with `USER node` declared before entrypoint `CMD`.

## Verification
- `npx --prefix packages/server tsx --test packages/server/test/dockerfile-audit.test.ts`: All 9 assertions passed.
- `npm --prefix packages/server test`: All 95 server tests passed cleanly.

## Self-Check: PASSED
