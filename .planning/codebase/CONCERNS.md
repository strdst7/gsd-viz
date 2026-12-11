# Codebase Concerns

**Analysis Date:** 2026-11-09

## Tech Debt

**Internal `gsd-core` Schema Coupling & Private Module Consumption:**
- Issue: `gsd-viz` visualizes and interacts with the adjacent `gsd-core` repository (`c:\Users\C-Fu\Documents\gsd-viz\gsd-core`) and `.planning/` directories. Attempting to directly import internal, compiled TypeScript artifacts (such as `gsd-core/bin/lib/*.cjs` or `gsd-core/src/state-md-schema.cts`) binds `gsd-viz` to private internal implementations, unversioned CJS module paths, and build pipeline artifacts (`npm run build:lib`).
- Files: `gsd-core/src/state-md-schema.cts`, `gsd-core/src/gate-schema-drift.cts`, `gsd-core/package.json`
- Impact: Internal refactors within `gsd-core` (such as changing module bundlers, modifying private module exports, or restructuring internal schemas) will immediately break `gsd-viz` data loading or runtime execution.
- Fix approach: Treat `gsd-core` artifacts as a formal protocol or external interface. In `gsd-viz`, ingest state via published CLI JSON outputs (`gsd-tools`, `gsd-mcp-server`), documented frontmatter specifications, or robust schema-agnostic parsers with fallback handling rather than deep internal requires.

**Fragmented State Derivation Logic (Frontmatter vs Body Text):**
- Issue: In `gsd-core`, `.planning/STATE.md` maintains dual state representation: YAML frontmatter and Markdown body tables/sections (`FIELD_CLASSIFICATION`, `FRONTMATTER_BODY_SOURCE`, ADR-3408, ADR-3473). Some tooling updates only frontmatter, while user edits often touch body sections.
- Files: `gsd-core/src/state-md-schema.cts`, `gsd-core/gsd-core/templates/state.md`
- Impact: If `gsd-viz` parses only frontmatter or only body markdown, it will display stale, inconsistent, or conflicting metrics (e.g., velocity, current plan status, phase progress).
- Fix approach: Implement a dual-layer reconciliation parser in `gsd-viz` mirroring `gsd-core`'s precedence rules, or enforce consuming synchronized frontmatter fields with clear UI indicators when frontmatter and body disagree.

## Known Bugs

**Divergence Between Source Schemas and Unbuilt CJS Libs:**
- Issue: In `gsd-core`, TypeScript source definitions (e.g. `src/state-md-schema.cts`) compile to `gsd-core/bin/lib/state-md-schema.cjs` via `npm run build:lib`. If `gsd-core` is edited or updated in the development tree without running the build step, the compiled `.cjs` files diverge silently from source templates.
- Files: `gsd-core/docs/how-to/change-the-state-md-schema.md`, `gsd-core/src/state-md-schema.cts`
- Symptoms: `gsd-viz` reading compiled artifacts or template files encounters outdated schema validations, missing keys, or mismatched field types.
- Trigger: Updating `gsd-core` branches or modifying state schema without executing `npm run build:lib && npm run regen:derived`.
- Workaround: In `gsd-viz`, avoid direct dependency on `gsd-core/bin/lib/` or execute a validation check verifying schema compatibility at startup.

## Security Considerations

**Unrestricted Filesystem Traversal & Path Traversal Risks:**
- Issue: A visualizer interacting with workspace directories must read `.planning/`, phase plans, tasks, git logs, and configuration files. Malformed paths, untrusted symlinks, or custom phase paths containing directory traversal characters (`../`) could expose host files.
- Files: `gsd-viz` filesystem readers, workspace path resolvers
- Current mitigation: Initial prompt guidance restricts path scopes, but runtime file-reading layers in `gsd-viz` need explicit boundary enforcement.
- Recommendations: Implement strict boundary sandboxing ensuring all file operations resolve strictly within `workspaceRoot` using `path.resolve` and verification that resolved paths start with the canonical root path.

**Exposure of Sensitive Data in Planning Artifacts & Git Logs:**
- Issue: `.planning/` files, discussion logs, and git commit history parsed by `gsd-viz` might contain accidental secrets, authentication tokens, API keys, or private environment snippets.
- Files: `.planning/discussion-log.md`, `.planning/config.json`, git history parsers
- Current mitigation: `gsd-core` ignores `.env*` files, but discussion logs and plan prompts can inadvertently capture credentials.
- Recommendations: Apply regex secret scrubbing (detecting API keys, authorization headers, private key blocks) before rendering logs or plan artifacts in visualizer views.

## Performance Bottlenecks

**Markdown AST Generation on Large Planning Hierarchies:**
- Problem: Projects with long histories accumulate dozens of phases in `.planning/phases/`, each containing multiple plans, research documents, and verification reports. Parsing all markdown files into full ASTs (e.g., via unified/remark) synchronously locks the event loop and UI thread.
- Files: `.planning/phases/**/PLAN.md`, `.planning/phases/**/SUMMARY.md`
- Cause: Repeated complete AST generation on disk sweeps instead of incremental header/frontmatter extraction.
- Improvement path: Use lightweight, stream-based frontmatter extractors (e.g., regex/yaml line scanning for the first ~50 lines) to index metadata, lazily loading full ASTs only when a user selects a specific plan or document to inspect.

**Unthrottled File System Watchers (Chokidar / `fs.watch` Storms):**
- Problem: During active agent execution (`gsd-execute-phase`), multiple subagents create, update, and commit files concurrently, generating rapid bursts of filesystem change events in `.planning/` and project source trees.
- Files: `gsd-viz` watcher service, `.planning/**`
- Cause: Naive file watchers without debounce or event coalescence trigger cascading re-parses, UI re-renders, and memory spikes.
- Improvement path: Introduce debounced event queues (e.g. 150-300ms coalescing windows), ignore high-churn scratch/temp directories (`.git/`, `node_modules/`), and use path-specific watch targets instead of recursively watching the whole workspace.

**Git History Log Traversal & Graph Rendering:**
- Problem: Extracting commit graphs, phase tag associations, and author activity from git CLI on large repositories causes high CPU latency and UI jank if performed synchronously or repeatedly.
- Files: `gsd-viz` git integration services
- Cause: Spawning heavy `git log` child processes repeatedly without caching.
- Improvement path: Cache git commit graphs with commit SHA invalidation checkpoints, paginate log queries, and offload graph layout algorithms to Web Workers.

## Fragile Areas

**Schema Evolution in `.planning/` Artifacts:**
- Files: `.planning/STATE.md`, `.planning/ROADMAP.md`, `.planning/PROJECT.md`, `.planning/config.json`
- Why fragile: `gsd-core` versions evolve their document layouts, frontmatter fields, and section headers (e.g. `gsd_state_version: '1.0'`, changing table headers in `ROADMAP.md`). Older projects or custom user modifications may lack expected headers or use legacy schemas.
- Safe modification: Build schema parsers in `gsd-viz` with resilient schema version detection, schema tolerance (treating unrecognised keys as passthrough), and fallback regex extractors when markdown structures deviate from standard templates.
- Test coverage: Establish fixtures covering multiple `gsd-core` template versions (v1.x legacy, current state schema, edge cases with missing frontmatter).

**Active Plan Execution Race Conditions:**
- Files: `.planning/STATE.md`, active plan status indicators
- Why fragile: While an agent is in the middle of executing a plan or switching phases, `.planning/STATE.md` or plan files may temporarily be in an intermediate or partially written state.
- Safe modification: Ensure `gsd-viz` file readers handle transient `ENOENT` / lock errors with retry logic, validating JSON/YAML integrity before dispatching updates to the UI store.
- Test coverage: Concurrency tests simulating rapid file writes and incomplete markdown blocks.

## Scaling Limits

**Repository Phase History:**
- Current capacity: Efficient for 10-20 phases (~100-200 markdown documents).
- Limit: At 50+ phases with hundreds of plan logs, summaries, and verification reports, in-memory caching of full text documents will consume significant browser/node memory (>500MB).
- Scaling path: Implement tiered storage in `gsd-viz`: metadata index in-memory (phases, status, titles), document contents fetched on-demand with LRU cache.

**Graph Visualization Node Count:**
- Current capacity: Interactive rendering (DOM/SVG) works smoothly up to ~300 nodes/edges.
- Limit: Complex dependency graphs (plans, tasks, files, UAT links) exceeding 1,000 entities cause frame drops and layout lag in pure SVG/DOM renderers.
- Scaling path: Switch to canvas-based or WebGL-accelerated rendering (e.g., Cytoscape.js with Canvas, PixiJS, or WebGL force layouts) with viewport culling and clustering for large phase graphs.

## Dependencies at Risk

**Direct Binary Invocation of `gsd-tools` / CLI Commands:**
- Risk: Invoking `gsd-tools` or `gsd_run` CLI scripts directly via child process spawns relies on host Node/environment configurations, execution policies on Windows (PowerShell vs CMD execution), and specific binary paths.
- Files: `gsd-core/bin/install.js`, `gsd-core/gsd-core/bin/gsd-tools.cjs`
- Impact: Process execution failures across different developer platforms (Windows path quoting, POSIX shell differences, node version discrepancies).
- Migration plan: Abstract tool invocation behind a robust CLI adapter layer with cross-platform argument quoting and standard JSON output parsing.

## Missing Critical Features

**Bidirectional State Validation & Safety Locks:**
- Problem: If `gsd-viz` provides interactive editing or trigger features (e.g., advancing phases, marking tasks complete, modifying `STATE.md`), it could conflict with active background CLI agents or write invalid frontmatter schemas.
- Blocks: Safe two-way interactions without risk of corrupting `.planning/` state files.

**Diagnostic / Drift Reporting Dashboard:**
- Problem: Currently there is no visual indicator showing whether the project's `.planning/` files adhere to the active `gsd-core` schema or have drifted.
- Blocks: Proactive notification to the user before CLI failures occur.

## Test Coverage Gaps

**Malformed Markdown & Corrupted Frontmatter Handling:**
- What's not tested: Parser resiliency when user hand-edits introduce malformed YAML frontmatter or unclosed code blocks in `.planning/STATE.md`.
- Files: `gsd-viz` document parsers
- Risk: Parser exceptions crash visualizer components or blank out the interface.
- Priority: High

**Cross-Platform Path Handling (Windows backslashes vs POSIX slashes):**
- What's not tested: Parsing relative paths in `.planning/` files (which typically use POSIX slashes `/`) across Windows host environments.
- Files: `gsd-viz` file resolvers
- Risk: Broken navigation links, failed file resolution, and duplicated paths in tree views.
- Priority: High

---

*Concerns audit: 2026-11-09*
