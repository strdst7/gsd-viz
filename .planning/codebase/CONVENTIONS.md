# Coding Conventions

**Analysis Date:** 2026-11-10

## Naming Patterns

### Files and Directories

- **TypeScript Source Files (`gsd-viz/src/`):** Use kebab-case for regular modules and utility files (e.g., `src/adapters/cli-bridge.ts`, `src/parsers/markdown-parser.ts`, `src/engine/wave-scheduler.ts`).
- **UI Components:** Use PascalCase for UI component files (e.g., `src/components/PhaseCard.tsx`, `src/components/RoadmapGraph.tsx`, `src/components/GateBadge.tsx`).
- **Type Definition Files:** Name declaration files with `.d.ts` or explicit type module naming in kebab-case (e.g., `src/models/phase-types.ts`, `src/models/gate-verdict.ts`).
- **Test Files:** Co-locate or place tests under `tests/` or alongside modules as `*.test.ts` / `*.spec.tsx` (e.g., `tests/parsers/markdown-parser.test.ts`, `src/components/PhaseCard.test.tsx`).
- **Core Engine Interop (`gsd-core/`):** Maintain existing `gsd-core` conventions: TypeScript CommonJS runtime in `gsd-core/src/*.cts`, compiled outputs in `gsd-core/gsd-core/bin/lib/*.cjs`, and tests in `gsd-core/tests/*.test.cjs`.

### Functions and Methods

- Use **camelCase** for standard functions, helper utilities, and object methods:
  ```typescript
  export function parsePhaseDocument(rawMarkdown: string): PhaseDocument;
  export async function executeGsdCommand(args: string[]): Promise<CommandResult>;
  ```
- React / UI Component functions MUST use **PascalCase**:
  ```tsx
  export function RoadmapGraph({ phases, activePhaseId }: RoadmapGraphProps): JSX.Element;
  ```
- Custom React Hooks MUST begin with the `use` prefix in camelCase:
  ```typescript
  export function usePhaseState(phaseId: string): PhaseStateResult;
  export function useWorkstreamWatcher(projectRoot: string): WorkstreamStatus;
  ```
- Predicate functions and type guards MUST use `is`, `has`, or `can` prefixes:
  ```typescript
  export function isGatePassed(verdict: GateVerdict): boolean;
  export function hasActiveWorkstream(state: ProjectState): boolean;
  ```

### Variables and Constants

- Use **camelCase** for local variables, parameter names, and object properties:
  ```typescript
  const parsedFrontmatter = extractFrontmatter(content);
  const activePhase = phases.find((p) => p.id === targetId);
  ```
- Use **SCREAMING_SNAKE_CASE** for top-level module constants, immutable default configurations, and timeout limits:
  ```typescript
  export const DEFAULT_CLI_TIMEOUT_MS = 15_000;
  export const MAX_RENDER_NODES = 500;
  export const SUPPORTED_PLANNING_DOCS = ['STATE.md', 'ROADMAP.md', 'PROJECT.md'] as const;
  ```
- Never use magic numbers for timeouts or thresholds; define named constants.

### Types and Interfaces

- Use **PascalCase** for TypeScript interfaces, type aliases, and enums:
  ```typescript
  export interface PhaseNode {
    id: string;
    title: string;
    status: PhaseLifecycleStatus;
    dependencies: string[];
  }

  export type PhaseLifecycleStatus =
    | 'not_started'
    | 'planned'
    | 'in_progress'
    | 'executed'
    | 'needs_review'
    | 'complete';
  ```
- Do not prefix interfaces with `I` (e.g., use `PhaseModel`, never `IPhaseModel`).
- Prefer discriminated unions with an explicit tag (e.g., `kind` or `status`) for state variations.

---

## Code Style & Formatting

### Formatting Configuration

- **Indentation:** 2 spaces (no tabs).
- **Line Width:** 100 characters max for source; clean wrapping for readability.
- **Semicolons:** Always required (`semi: true`).
- **Quotes:** Single quotes (`'`) for strings in TypeScript/JavaScript; backticks (`` ` ``) for interpolated template literals; double quotes (`"`) inside JSX attributes and JSON.
- **Trailing Commas:** ES5 style or `all` for multiline objects, arrays, and parameter lists.
- **Line Endings:** Enforce LF (`\n`). Ban CRLF in git checks and avoid CRLF-fragile string splitting (`split(/\r?\n/)` is strictly required when splitting line content).

### Linting & Static Analysis

Following the rigorous standards from `gsd-core` (ADR 452, ADR 1703, ADR 3212, and ADR 456), `gsd-viz` adheres to ESLint flat configuration (`eslint.config.mjs`) with TypeScript-ESLint:

- **Strict TypeScript Checks:**
  - `no-var`: `error` (always enforce `const` / `let`).
  - `prefer-const`: `warn` / `error`.
  - `@typescript-eslint/no-explicit-any`: `warn` (require explicit typing; use `unknown` if shape is unverified).
  - `@typescript-eslint/explicit-function-return-type`: enforce for public API and module exports.
  - `no-unused-vars`: `warn` with pattern `argsIgnorePattern: '^_'`, `varsIgnorePattern: '^_'`.
- **Portability & Safety Rules (Inherited from GSD Core):**
  - **No CRLF-fragile split (`local/no-crlf-fragile-split`):** Never do `.split('\n')` on read file contents without handling `\r?`. Always use a regex `/\r?\n/` or a dedicated newline normalization utility.
  - **No hardcoded POSIX paths in OS operations (`local/no-hardcoded-tmp`, `local/no-path-literal-in-assert`):** Use `node:path` (`path.join`, `path.resolve`) and `path.normalize`. Do not compare paths with hardcoded forward-slash strings on Windows/POSIX interchangeably.
  - **No raw subprocess without timeouts (`local/require-subprocess-timeout`):** Every CLI call to `gsd-tools.cjs` or `git` must specify an explicit `timeout` / `timeoutMs` option bounded by a named constant.
  - **No ad-hoc regex escapes (`local/no-adhoc-regex-escape`):** Use a tested regex escaping function (such as `escapeRegex` from `gsd-core/src/phase-id.cts`) rather than inline `.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`.
  - **No unbounded directory walks (`local/no-unbounded-dirname-walk`):** Any ancestor directory walk must terminate at drive roots or project boundaries.

---

## Import Organization

Imports must be ordered cleanly in logical groups separated by a single newline:

1. **Node Built-ins** (prefixed with `node:` scheme):
   ```typescript
   import fs from 'node:fs';
   import path from 'node:path';
   import { spawn } from 'node:child_process';
   ```
2. **External Packages / Libraries:**
   ```typescript
   import React, { useState, useEffect, useMemo } from 'react';
   import { parse } from 'yaml';
   ```
3. **Internal Path Aliases & Core Models (`@/` or relative core links):**
   ```typescript
   import { PhaseNode, GateVerdict } from '@/models/phase-types';
   import { runGsdTools } from '@/adapters/cli-bridge';
   ```
4. **Local Sub-components & Relative Modules:**
   ```typescript
   import { PhaseStatusBadge } from './PhaseStatusBadge';
   import { formatDuration } from '../utils/time-formatters';
   ```
5. **Stylesheets / Asset Imports:**
   ```typescript
   import './RoadmapGraph.css';
   ```

**Rules:**
- Do not use circular imports.
- Do not use barrel file re-exports (`index.ts`) indiscriminately for deep module hierarchies if they obscure source ownership or bloat bundle trees.

---

## Error Handling

### Fail-Closed Design

- Follow `gsd-core`'s philosophy: **fail closed on unverified or corrupt input**.
- If a `.planning/` document has invalid frontmatter or corrupt syntax:
  - Return a typed error object or a degraded diagnostic state (e.g., `{ status: 'unparseable', error: ... }`).
  - Do NOT silently swallow errors with empty fallback defaults (e.g., never do `catch { return []; }` or `catch { return null; }` without logging or propagating a degraded verdict).
  - Explicitly identify the reason code (e.g., `invalid_frontmatter`, `phase_dir_not_found`, `git_timeout`).

### Custom Error Types

- Define clear domain errors extending `Error`:
  ```typescript
  export class GsdBridgeError extends Error {
    constructor(
      message: string,
      public readonly code: string,
      public readonly command: string[],
      public readonly exitCode?: number
    ) {
      super(message);
      this.name = 'GsdBridgeError';
    }
  }
  ```

### Boundary Containment

- All filesystem operations querying `.planning/` or repo artifacts must sanitize and confine target paths within the resolved `projectRoot` to prevent path traversal attacks:
  ```typescript
  const resolved = path.resolve(projectRoot, userSuppliedPath);
  if (!resolved.startsWith(projectRoot + path.sep) && resolved !== projectRoot) {
    throw new Error(`Path traversal violation: ${userSuppliedPath}`);
  }
  ```

---

## Logging & Diagnostics

- **Frontend / UI:** Use structured browser console logging or telemetry contexts for state updates. Avoid spamming logs during UI renders.
- **CLI Bridge & Ingestion:** Use structured diagnostic logging (level, timestamp, action, duration):
  ```typescript
  logger.debug('Executing gsd-tools command', { command: args, timeoutMs });
  ```
- **Redaction:** Never log raw sensitive environment variables, auth tokens, or private keys (respect `<forbidden_files>` and `gsd-core`'s secret redaction patterns in `observability/redaction.cjs`).

---

## Git & PR Hygiene

### Commit Message Standards

`gsd-viz` adopts the Conventional Commits specification used across the GSD ecosystem:

```text
<type>(<scope>): <short imperative summary>

[optional body explaining context, rationale, and consequences]

[optional issue reference: e.g., Closes #123]
```

- **Types:**
  - `feat`: A new user-facing visualizer feature or view
  - `fix`: A bug fix in parsing, rendering, or bridge execution
  - `refactor`: Code reorganization without functional change
  - `test`: Adding or updating tests
  - `perf`: Performance improvement (e.g., graph layout caching)
  - `docs`: Documentation updates
  - `chore`: Tooling, build config, dependency bumps
- **Scope:** Name the component or layer (e.g., `feat(roadmap-dag): add wave clustering view`, `fix(cli-bridge): handle windows carriage returns`).
- **Plan Commit Anchors:** When executing phase plans, prefix commits with `<type>(<phase>-<plan>):` to allow automatic evaluation-scope tracking (e.g., `feat(01-01): scaffold initial visualizer app`).

### Pull Request & Branch Hygiene

- **Branch Naming:**
  - `feat/<issue#>-<short-slug>`
  - `fix/<issue#>-<short-slug>`
  - `chore/<issue#>-<short-slug>`
- **PR Rules:**
  - Every PR must include unit tests demonstrating correctness.
  - No PR may disable or bypass lint rules with unreviewed pragmas.
  - Maintain clean commit history; rebase against integration branches (`next` or `main`) prior to merge.

---

*Convention analysis: 2026-11-10*
