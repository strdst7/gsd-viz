<!-- refreshed: 2026-11-10 -->
# Architecture

**Analysis Date:** 2026-11-10

## System Overview

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                            gsd-viz Visualizer Tier                          │
│        (UI Frontend, State Graph Inspector, Interactive Planning Dashboard) │
├───────────────────────┬─────────────────────────────┬───────────────────────┤
│   Project & State UI  │   Roadmap & Wave DAG View   │  Workstream & Verifier│
│  `src/views/state/`   │    `src/views/roadmap/`     │   `src/views/uat/`    │
└───────────┬───────────┴──────────────┬──────────────┴───────────┬───────────┘
            │                          │                          │
            ▼                          ▼                          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                       gsd-viz Adapters & Ingestion Engine                   │
│                       `src/adapters/` & `src/parsers/`                      │
├─────────────────────────────────────────────────────────────────────────────┤
│  • Markdown Frontmatter & AST Parsers (`STATE.md`, `ROADMAP.md`, `PLAN.md`) │
│  • Workstream & Git Worktree Explorer (`.planning/`, `.git/worktrees`)      │
│  • Core Runtime Interop & CLI Bridge (`gsd-core/bin/gsd-tools.cjs`)         │
│  • Companion MCP Client / Stdio RPC (`gsd-core/bin/gsd-mcp-server.js`)      │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          gsd-core Engine Subsystem                          │
│                         `gsd-core/` (Local Engine)                          │
├─────────────────────────────────────────────────────────────────────────────┤
│  • Command Routing Hub (`gsd-core/src/command-routing-hub.cts`)             │
│  • Phase Lifecycle & State Machine (`gsd-core/src/phase-lifecycle.cts`)     │
│  • Gate Predicate & UAT Engine (`gsd-core/src/gate-predicate-evaluator.cts`)│
│  • Workstream Store & Git Safety (`gsd-core/src/worktree-safety.cts`)       │
│  • Capabilities & Agent Directives (`gsd-core/capabilities/`, `agents/`)    │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                   Underlying File Persistence & Git Storage                 │
│   `.planning/` (`STATE.md`, `ROADMAP.md`, `PROJECT.md`, `REQUIREMENTS.md`)  │
│   Git branches, commit trees, and active worktrees                          │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| `gsd-viz` Ingestion & Parsers | Ingests `.planning/` artifacts, converts markdown state tables/metadata into structured JSON/AST models for visualization | `src/parsers/` |
| `gsd-viz` Projection & Graph Engine | Computes phase dependencies, plan wave DAGs, verification gate states, and workstream timelines | `src/engine/` |
| `gsd-viz` UI Layer | Renders interactive phase roadmaps, execution state inspects, UAT checklists, and agent prompt diagnostics | `src/components/`, `src/views/` |
| `gsd-viz` Core CLI Bridge | Executes deterministic CLI projections via `gsd-tools.cjs` to query runtime status and run verification checks | `src/adapters/cli-bridge.ts` |
| `gsd-core` CLI Routing Hub | Subcommand router parsing commands and executing deterministic projections | `gsd-core/src/command-routing-hub.cts` |
| `gsd-core` State IO & Contracts | Authoritative state reader/writer enforcing the `.planning/STATE.md` contract schema | `gsd-core/src/state-io.cts`, `gsd-core/src/state-contract.cts` |
| `gsd-core` Phase Lifecycle | State machine governing phase transitions (explore → plan → execute → verify → ship) | `gsd-core/src/phase-lifecycle.cts` |
| `gsd-core` Gate Predicate Evaluator | Fail-closed evaluation of TDD evidence, API coverage, codebase drift, and UAT gates | `gsd-core/src/gate-predicate-evaluator.cts` |
| `gsd-core` Worktree Safety | Git isolation manager creating, tracking, and pruning atomic worktrees for phase executions | `gsd-core/src/worktree-safety.cts` |
| `gsd-core` Companion MCP Server | Stdio JSON-RPC interface exposing GSD tools and state queries to external agentic harnesses | `gsd-core/bin/gsd-mcp-server.js` |

## Pattern Overview

**Overall:** Decoupled Hexagonal / Observer Visualizer over a Deterministic File-Backed State Machine Engine (`gsd-core`).

**Key Characteristics:**
- **Source of Truth in Files:** `gsd-core` persists project reality directly in `.planning/` (`STATE.md`, `ROADMAP.md`, `PROJECT.md`, `REQUIREMENTS.md`, `phases/`). `gsd-viz` acts as a read-heavy projection and interactive control surface that ingests this state.
- **Fail-Closed Execution Seam:** `gsd-viz` does not duplicate planning state-transition validation. Instead, state transitions and validations are delegated to `gsd-core`'s deterministic CLI (`gsd-tools.cjs`) or its companion MCP server (`gsd-mcp-server.js`).
- **Graph & Wave DAG Modeling:** `gsd-viz` transforms the linear and wave definitions in `ROADMAP.md` and `PLAN.md` into directed acyclic graphs (DAGs) representing parallel execution waves and dependency blocking.
- **Multi-Runtime Context Rendering:** Visualizes agent personas (`gsd-core/agents/*.md`), runtime capabilities (`gsd-core/capabilities/`), and slash command workflows across various host targets (Claude Code, Antigravity, OpenCode, Codex, Pi).

## Layers

**Visualizer Presentation Layer (`gsd-viz` UI):**
- Purpose: Render visual dashboards, node graphs, milestone timelines, and interactive inspectors for developers.
- Location: `src/` (root visualizer workspace).
- Contains: UI components, layouts, theme styling, state store hooks, and graph visualizers.
- Depends on: Visualizer Ingestion & Graph Engine, Core CLI Bridge.
- Used by: End-user developer inspecting or driving GSD workflows in the browser or desktop window.

**Visualizer Ingestion & Bridge Layer (`gsd-viz` Domain/Adapters):**
- Purpose: Parse `.planning/` files, stream git worktree status, and communicate with `gsd-core` tooling.
- Location: `src/adapters/`, `src/parsers/`, `src/models/`.
- Contains: Markdown/YAML frontmatter parsers, JSON schema validators, process runners for `gsd-tools.cjs`.
- Depends on: `gsd-core/bin/gsd-tools.cjs`, `gsd-core/bin/gsd-mcp-server.js`, and the `.planning/` filesystem.
- Used by: Visualizer Presentation Layer.

**Core Runtime Engine Layer (`gsd-core`):**
- Purpose: Deterministic state mutations, gate evaluation, worktree lifecycle, and agent command orchestration.
- Location: `gsd-core/src/`, `gsd-core/gsd-core/bin/`.
- Contains: Strongly typed CommonJS TypeScript sources (`*.cts`) and compiled CLI shims (`gsd-tools.cjs`).
- Depends on: Git binary, Node.js runtime, file system.
- Used by: Host AI agents, developer CLI invocations, and `gsd-viz` bridge layer.

**Persistence & Repository Layer:**
- Purpose: Durable storage for roadmap phases, task states, test evidence, and codebase artifacts.
- Location: `.planning/`, `.git/`.
- Contains: Spec-driven markdown docs, active workstream manifests, git refs and worktree directories.
- Depends on: OS filesystem.
- Used by: Both `gsd-core` and `gsd-viz`.

## Data Flow

### Primary Visualization Path (Ingesting Project State)

1. **Workspace Scan:** `gsd-viz` locates the target `.planning/` directory (either in repo root or target repository).
2. **File Ingestion:** Ingestion layer reads `STATE.md`, `ROADMAP.md`, `PROJECT.md`, and active phase directory (`.planning/phases/**`).
3. **AST & Frontmatter Extraction:** Markdown tables, YAML frontmatter, task checkboxes (`[x]`, `[ ]`), and gate verdicts are parsed into strongly typed domain objects (`Plan`, `Phase`, `GateResult`, `Workstream`).
4. **DAG Graph Assembly:** Engine links phase prerequisites and wave plans into execution nodes and edges.
5. **UI Rendering:** The dashboard updates state indicators, showing completed vs in-flight tasks, current blockers, and health metrics.

### Interactive Mutation / Action Trigger Path

1. **User Action:** Developer triggers a command (e.g. "Run Verification Gate", "Advance Phase", "Inspect Worktree") via the visualizer UI.
2. **Bridge Dispatch:** `gsd-viz` executes `gsd-tools.cjs` (or invokes JSON-RPC call to `gsd-mcp-server.js`) with the requested action.
3. **Core Validation:** `gsd-core/src/gate-predicate-evaluator.cts` and `phase-lifecycle.cts` execute checks deterministically.
4. **State Transition:** If validation passes, `gsd-core/src/state-transition.cts` writes updated state atomically to `.planning/STATE.md`.
5. **Reactive Refresh:** `gsd-viz` detects file changes (via fs watch or exit output) and refreshes the graph display.

## Key Abstractions

**`PhaseState` & `PlanState`:**
- Purpose: Represents the lifecycle status of a phase (`planned`, `in-progress`, `verifying`, `complete`) and its individual plans.
- Source Reference: `gsd-core/src/phase.cts`, `gsd-core/src/state-contract.cts`.
- Pattern: State Machine enumeration with strict transition preconditions.

**`GatePredicate`:**
- Purpose: Encapsulates fail-closed criteria for phase completion (UAT checks, test coverage floors, Nyquist validation, uncommitted drift).
- Source Reference: `gsd-core/src/gate-predicate-evaluator.cts`, `gsd-core/src/uat-predicate.cts`.
- Pattern: Predicate Evaluator with degraded verdict detection.

**`WorkstreamContext`:**
- Purpose: Encapsulates isolated development context, linking a feature branch, git worktree, and planning state.
- Source Reference: `gsd-core/src/active-workstream-store.cts`, `gsd-core/src/worktree-safety.cts`.
- Pattern: Workspace sandbox isolation.

## Architectural Constraints

- **Single Source of Truth:** `gsd-viz` must treat `.planning/` markdown files and `gsd-core` state machines as authoritative. It must not maintain an out-of-band persistent database that diverges from repository git state.
- **Cross-Platform Path Portability:** Filesystem paths between Windows (PowerShell/cmd) and POSIX systems must be normalized across all bridges and UI references (using POSIX forward slashes internally).
- **Subprocess & Concurrency Safety:** CLI commands invoked by `gsd-viz` must respect git index locks and worktree locks (`worktree-safety.cts`).
- **Non-Destructive Operations:** Visualizer operations should never bypass `gsd-core` safety gates or force-clean uncommitted worktrees without user confirmation.

## Anti-Patterns

### State Mutation Bypass

**What happens:** Modifying `.planning/STATE.md` or `.planning/ROADMAP.md` directly with custom string replacements from `gsd-viz` instead of delegating through `gsd-core` CLI/state routines.
**Why it's wrong:** `gsd-core` enforces strict state schema validation (`state-md-schema.cts`), lock checks, and transition hooks. Ad-hoc mutations lead to corrupted planning states that break agent CLI workflows.
**Do this instead:** Call `gsd-tools.cjs state update ...` or use `gsd-core/src/state-io.cts` contracts.

### Synthetic In-Memory State Divergence

**What happens:** Storing visualizer UI edits exclusively in client state without syncing back to disk or waiting for file system reconciliation.
**Why it's wrong:** The AI agent operates in the terminal and file system; if `gsd-viz` diverges from the on-disk `.planning/` state, agents and human developers see conflicting progress indicators.
**Do this instead:** Model the UI as a reactive observer over the `.planning/` directory backed by file watchers.

## Error Handling

**Strategy:** Fail-closed validation with clear diagnostic reporting.
- Engine CLI failures exit with deterministic non-zero exit codes.
- Ingestion errors (corrupted markdown frontmatter, missing tables) generate visual warning annotations on the corresponding phase node rather than crashing the UI.

## Cross-Cutting Concerns

**Logging & Diagnostics:** `gsd-core/src/observability/` provides structured logging and secret redaction (`secret-filter.cts`). `gsd-viz` surfaces these event streams for real-time debugging.
**Security & Redaction:** Visualizer inspection views must sanitize environment variables and tokens following `gsd-core` redaction guidelines (`.secretscanignore`, `forbidden_files`).
**Portability:** Works across local developer machines regardless of shell environment (PowerShell, Bash, Zsh).

---

*Architecture analysis: 2026-11-10*
