# Codebase Structure

**Analysis Date:** 2026-11-10

## Directory Layout

```text
gsd-viz/
├── .git/                      # Local Git repository
├── .planning/                 # Spec-driven planning and project management documents
│   └── codebase/              # Codebase analysis documents (ARCHITECTURE.md, STRUCTURE.md, etc.)
├── gsd-core/                  # Embedded/adjacent GSD core engine repository
│   ├── agents/                # Subagent persona markdown definitions (gsd-planner, gsd-executor, etc.)
│   ├── assets/                # Static assets, branding, and templates
│   ├── bin/                   # Entry binaries (install.js, gsd-mcp-server.js)
│   ├── capabilities/          # Capability definitions, manifests, and schemas
│   ├── commands/              # Slash command specifications by runtime
│   │   └── gsd/               # Canonical GSD command definitions (onboard.md, plan-phase.md, etc.)
│   ├── docs/                  # Architecture Decision Records (ADR), PRDs, and research notes
│   │   ├── adr/               # 100+ ADRs establishing project constraints
│   │   ├── prd/               # Product Requirements Documents
│   │   └── research/          # Investigative technical briefs
│   ├── eslint-rules/          # Custom AST ESLint rules enforcing repository constraints
│   ├── gsd-core/              # Core runtime package root
│   │   ├── bin/               # CLI dispatch shim (gsd-tools.cjs) and compiled libs (bin/lib/)
│   │   ├── references/        # Shared directives and prompt references
│   │   └── workflows/         # Core workflow meta-prompts (onboard.md, plan-phase.md, etc.)
│   ├── hooks/                 # Lifecycle and host agent hook scripts
│   ├── pi/                    # Pi agent integration package
│   ├── scripts/               # Build, validation, and test harness scripts
│   ├── skills/                # Agent skills packaged with SKILL.md declarations
│   ├── src/                   # TypeScript CommonJS runtime engine source (.cts files)
│   │   ├── health-diagnostic-rules/ # Health check rules
│   │   ├── host-integration-adapters/ # Host-specific adapters (Claude, Antigravity, OpenCode)
│   │   ├── installer-migrations/    # Migration routines
│   │   ├── observability/           # Structured events, logger, and secret redaction
│   │   └── vendor/                  # Vendor shims and types
│   ├── tests/                 # Comprehensive multi-suite test harness
│   └── vscode/                # VS Code extension integration
└── src/                       # [Target] gsd-viz Visualizer frontend and ingestion source (to be created)
    ├── adapters/              # Adapters for gsd-core CLI (`gsd-tools.cjs`) & MCP server
    ├── components/            # UI component library (roadmap DAG, phase timeline, gate badge)
    ├── engine/                # Dependency graph calculation & wave scheduling logic
    ├── models/                # Typed domain models for phases, plans, gates, and workstreams
    ├── parsers/               # Markdown/YAML AST parsers for .planning/ artifacts
    └── views/                 # Top-level view dashboards (Overview, Roadmap, Verification, Workstreams)
```

## Directory Purposes

**`gsd-viz/` (Root Visualizer Project):**
- Purpose: Contains the visualizer application for inspecting, querying, and interacting with GSD workflows and planning state.
- Key files: `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/STRUCTURE.md`.

**`.planning/`:**
- Purpose: Holds project memory, specs, state tracking, and codebase analysis for `gsd-viz`.
- Contains: `STATE.md`, `ROADMAP.md`, `PROJECT.md`, `REQUIREMENTS.md`, and `codebase/` documentation.
- Key files: `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/STRUCTURE.md`.

**`gsd-core/`:**
- Purpose: The core GSD engine codebase containing the state machine, CLI dispatcher, agent specifications, and test harness.
- Key files: `gsd-core/package.json`, `gsd-core/gsd-core/bin/gsd-tools.cjs`.

**`gsd-core/agents/`:**
- Purpose: Subagent role prompts and persona definitions (researcher, planner, executor, verifier, debugger).
- Consumption in `gsd-viz`: Visualizer maps agent personas and role boundaries into the agent orchestration graph view.

**`gsd-core/commands/gsd/` and `gsd-core/gsd-core/workflows/`:**
- Purpose: Host slash command specifications and canonical workflow definitions.
- Consumption in `gsd-viz`: Visualizer renders workflow steps, stage gates, and interactive action buttons corresponding to these commands.

**`gsd-core/docs/adr/`:**
- Purpose: Authoritative architectural decision records (ADR-0001 through ADR-6081).
- Consumption in `gsd-viz`: Ingested into the "Decisions & Governance" panel to show locked constraints and rationale.

**`gsd-core/src/`:**
- Purpose: TypeScript sources (`*.cts`) implementing CLI routing, gate checking, worktree safety, and state machine persistence.
- Key files: `src/command-routing-hub.cts`, `src/phase-lifecycle.cts`, `src/gate-predicate-evaluator.cts`, `src/worktree-safety.cts`.

**`gsd-core/gsd-core/bin/`:**
- Purpose: Compiled distribution assets and execution CLI shim.
- Key files: `gsd-core/gsd-core/bin/gsd-tools.cjs`.
- Consumption in `gsd-viz`: Target executable for programmatic subcommands and live status queries.

**`src/` (Planned Visualizer Implementation):**
- Purpose: Implementation modules for `gsd-viz` (UI, adapters, parsers, and engines).
- Contains: Frontend UI framework files (React/Vue/Svelte or Webview), graph canvas layouts, and ingestion engines.

## Key File Locations

**Entry Points:**
- `gsd-core/gsd-core/bin/gsd-tools.cjs`: Main CLI dispatch shim for `gsd-core`.
- `gsd-core/bin/gsd-mcp-server.js`: Companion MCP server entry point.
- `gsd-core/bin/install.js`: Multi-agent installer script.
- `src/index.ts` / `src/main.ts` (Planned): Visualizer application entry point.

**Planning & Governance:**
- `.planning/PROJECT.md`: Project intent, context, and core value definition.
- `.planning/ROADMAP.md`: Milestone phases, dependencies, and deliverables.
- `.planning/STATE.md`: Active phase, completed plans, and blockers.
- `gsd-core/docs/adr/`: Architecture decision records.

**Core Engine Logic (`gsd-core/src/`):**
- `gsd-core/src/command-routing-hub.cts`: Command dispatch router.
- `gsd-core/src/state-io.cts`: State file reader/writer.
- `gsd-core/src/gate-predicate-evaluator.cts`: Gate criteria evaluator.
- `gsd-core/src/worktree-safety.cts`: Git worktree safety and isolation.
- `gsd-core/src/active-workstream-store.cts`: Workstream management.

## Naming Conventions

**Files:**
- TypeScript Source (`gsd-core`): kebab-case with `.cts` extension (e.g. `gate-predicate-evaluator.cts`).
- Visualizer Source (`gsd-viz`): kebab-case or PascalCase for components (e.g. `roadmap-dag.tsx`, `PhaseCard.tsx`).
- Planning Documents: UPPERCASE markdown in `.planning/` (e.g. `ROADMAP.md`, `STATE.md`).
- Slash Commands: kebab-case markdown in `commands/gsd/` (e.g. `plan-phase.md`).

**Directories:**
- Top-level and source packages: kebab-case (e.g. `gsd-core`, `health-diagnostic-rules`).
- Feature views in `gsd-viz`: kebab-case (e.g. `views/roadmap/`, `views/workstreams/`).

## Where to Add New Code

**New Visualizer UI View:**
- Directory: `src/views/<view-name>/`
- Responsibilities: Render UI layout and connect with data store/hooks.

**New Parser or Ingestor for GSD Artifacts:**
- Directory: `src/parsers/`
- Responsibilities: Parse markdown structures (`PLAN.md`, `SUMMARY.md`, `ADR-*.md`) into typed TypeScript objects.

**New CLI Bridge or Adapter:**
- Directory: `src/adapters/`
- Responsibilities: Wrap `gsd-core/bin/gsd-tools.cjs` or MCP calls with typed promises and error handlers.

**New Graph / Layout Algorithms:**
- Directory: `src/engine/`
- Responsibilities: Compute node coordinates, wave levels, and critical path highlights.

## Special Directories

**`gsd-core/`:**
- Purpose: Contains the complete GSD core repository submodule/subtree.
- Committed: Yes.
- Generated: No.

**`.planning/`:**
- Purpose: GSD workflow persistence and state memory.
- Committed: Yes.
- Generated: Mixed (hand-crafted intent + tool-updated state).

**`.planning/codebase/`:**
- Purpose: Living architectural maps and codebase conventions generated by GSD codebase mappers.
- Committed: Yes.
- Generated: Yes.

---

*Structure analysis: 2026-11-10*
