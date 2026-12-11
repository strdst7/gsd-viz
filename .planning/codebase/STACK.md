# Technology Stack
**Analysis Date:** 2026-11-09

## Languages

**Primary:**
- TypeScript 6.0.3 - Core engine sources in `gsd-core/src/**/*.cts` targeting NodeNext CommonJS output, and upcoming `gsd-viz` visualizer application code in `src/`.
- JavaScript (Node.js CommonJS & ESM) - Build scripts in `gsd-core/scripts/*.cjs`, compiled runtime shims in `gsd-core/gsd-core/bin/lib/*.cjs`, binary entry points in `gsd-core/bin/*.js`, and ESLint configurations in `gsd-core/eslint.config.mjs`.

**Secondary:**
- Markdown (CommonMark with YAML Frontmatter) - Primary data serialization for spec-driven development artifacts in `.planning/` (`STATE.md`, `ROADMAP.md`, `PROJECT.md`, `REQUIREMENTS.md`, `PLAN.md`, `SUMMARY.md`), agent definitions in `gsd-core/agents/*.md`, and workflow definitions in `gsd-core/gsd-core/workflows/**/*.md`.
- JSON / JSONC - Configuration schemas, model catalogs, and manifests in `gsd-core/gsd-core/bin/shared/*.json`, `gsd-core/package.json`, and host plugin descriptors in `gsd-core/.claude-plugin/` and `gsd-core/.opencode/`.
- Shell Scripting (Bash / PowerShell) - Shell test wrappers and runners in `gsd-core/gsd-core/bin/gsd_run`, `gsd-core/gsd-core/bin/shared/exit-codes.sh`, and local automation scripts.

## Runtime

**Environment:**
- Node.js v24.19.0 (Engine requirement: `>=24.0.0` defined in `gsd-core/package.json:71`). Supports modern ES2022+ standards, native Node test runner, and native RegExp extensions (`ES2025.RegExp`).

**Package Manager:**
- npm 11.17.0 (Engine requirement: `>=10.0.0`).
- Lockfile: `package-lock.json` present and committed at `gsd-core/package-lock.json` (lockfileVersion 3).

## Frameworks

**Core:**
- `@anthropic-ai/claude-agent-sdk` (^0.2.84) - Agentic harness integration, Claude orchestration, and tool execution protocols.
- `ws` (^8.21.0) - High-performance WebSocket client/server used for real-time IPC, daemon event loops, and IDE socket communication.

**Testing:**
- Node.js Native Test Runner (`node:test`) - Core test harness executed via `gsd-core/scripts/run-tests.cjs` across unit, integration, install, security, and QA suites.
- `c8` (^11.0.0) - Code coverage enforcement tracking line (70% floor) and branch (60% floor) coverage for `gsd-core/gsd-core/bin/lib/**/*.cjs`.
- `fast-check` (^4.8.0) - Property-based testing framework validating edge cases in string/phase parsing and markdown grammar parsing.
- `@stryker-mutator/core` (^9.6.1) & `@stryker-mutator/tap-runner` (^9.6.1) - Mutation testing framework evaluating test suite resilience and fault-detection capabilities.
- `tap-parser` (18.3.4) - TAP stream parsing and test result extraction.

**Build/Dev:**
- `typescript` (^6.0.3) - Static typing and transpilation using project configuration in `gsd-core/tsconfig.build.json` and typechecking in `gsd-core/tsconfig.json`.
- `esbuild` (0.28.2) - High-speed bundling and code transformation for runtime hooks and distribution packaging.
- `eslint` (^9.39.4) - Linting engine configured via flat config in `gsd-core/eslint.config.mjs`, utilizing `@eslint/js`, `typescript-eslint` (^8.60.0), `eslint-plugin-n` (^17.24.0), and `eslint-plugin-no-only-tests` (^3.4.0).

## Key Dependencies

**Critical:**
- `gpt-tokenizer` (4.0.0) - BPE token estimation used by `gsd-core/src/phase-estimation.cts` to calculate context window utilization and smart-zone token thresholds (e.g. `workflow.smart_zone_tokens`).
- `js-yaml` (^4.3.2) - YAML frontmatter extraction and AST parsing for spec-driven documentation; also maintained as vendored artifact in `gsd-core/gsd-core/bin/lib/vendor/js-yaml.cjs`.
- `re2js` (^2.8.7) - Linear-time regular expression engine providing ReDoS-safe execution for user-supplied search patterns, filter tokens, and frontmatter parsing (`gsd-core/gsd-core/bin/lib/vendor/re2js.cjs`).
- `saxes` (6.0.0) - Pure JavaScript SAX XML parser used for parsing structured model responses and XML prompt blocks (`gsd-core/gsd-core/bin/lib/vendor/saxes.cjs`).

**Infrastructure:**
- `fallow` (^3.34.0, optional) - Static code analysis and dead-code verification.
- `espree` (^10.4.0) - ECMAScript parser powering custom AST-level repository linters in `gsd-core/scripts/`.
- `globals` (^16.5.0) - Global identifier definitions for ESLint configurations.

## Configuration

**Environment:**
- Configured through repository files and environment variables. Key runtime configuration is loaded by `gsd-core/src/config-loader.cts` from `.planning/config.json`, project defaults, and system-level fallback files.
- Command-line parameters and process environment flags (e.g. `GIT_LOCATION_ENV_VARS`, timeout overrides, and `--no-prompts`).

**Build:**
- `gsd-core/tsconfig.build.json`: Compiles TS files (`src/**/*.cts`) into CommonJS (`gsd-core/bin/lib/*.cjs`) targeting ES2022 with NodeNext module resolution.
- `gsd-core/tsconfig.json`: Project reference typecheck config with `noEmit: true`.
- `gsd-core/eslint.config.mjs`: Flat ESLint config with custom rules in `gsd-core/eslint-rules/`.
- `gsd-core/stryker.config.mjs`: Mutation testing configuration using tap runner and c8 coverage analysis.

## Platform Requirements

**Development:**
- Cross-platform support across Windows (PowerShell / cmd.exe / bash), macOS, and Linux.
- Node.js >= 24.0.0, npm >= 10.0.0, Git >= 2.40.0.
- POSIX-compliant path normalization handled through `gsd-core/src/core-utils.cts` (`toPosixPath`).

**Production:**
- Embeddable npm package (`@opengsd/gsd-core`) running locally as a CLI binary (`gsd-tools`, `gsd-mcp-server`), or integrated as a visualizer host within `gsd-viz` (web application / desktop electron / local dev server).

---

*Stack analysis: 2026-11-09*
