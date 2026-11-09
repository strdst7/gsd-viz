# Testing Patterns

**Analysis Date:** 2026-11-10

## Test Framework

### Runner & Harness Architecture

`gsd-viz` operates in synergy with `gsd-core` and uses a dual-level testing setup:
1. **Frontend / Application Tests:** **Vitest** (or Node Test runner with `@testing-library/react` and JSDOM / Happy-DOM) for UI components, state stores, and rendering logic.
2. **Ingestion, Parsers & CLI Bridge Tests:** Node built-in test runner (`node:test`, `node:assert/strict`) or Vitest for lightning-fast, zero-overhead unit execution matching `gsd-core` conventions.
3. **Mutation Testing:** **Stryker** (`@stryker-mutator/core`) configured to ensure tests are non-vacuous and catch behavioral bugs.

**Key Config Files:**
- `vitest.config.ts`: Configures runner environment, aliases (`@/*`), test inclusion, and coverage settings.
- `tsconfig.json`: Includes test files with Node and DOM type declarations.

### Run Commands

```bash
npm test                       # Run all tests across the repository
npm run test:unit              # Run unit tests only
npm run test:ui                # Run UI component tests with DOM simulation
npm run test:watch             # Run tests in interactive watch mode
npm run test:coverage          # Run test suite with c8 or Vitest coverage reporting
npm run test:mutation          # Run Stryker mutation testing against modified surfaces
```

---

## Test File Organization

### Organization Strategy

- **Parser & Adapter Tests:** Co-located in `tests/` or alongside implementation modules in `src/`.
- **UI Component Tests:** Co-located in component folders as `ComponentName.test.tsx` for immediate proximity to component definitions.
- **Fixtures:** Stored under `tests/fixtures/` structured by domain (adversarial markdown files, sample `.planning` directories, corrupted state documents).

```text
gsd-viz/
├── src/
│   ├── components/
│   │   ├── PhaseCard.tsx
│   │   └── PhaseCard.test.tsx
│   ├── parsers/
│   │   ├── markdown-parser.ts
│   │   └── markdown-parser.test.ts
├── tests/
│   ├── adapters/
│   │   └── cli-bridge.test.ts
│   ├── fixtures/
│   │   ├── planning-valid/
│   │   │   ├── STATE.md
│   │   │   └── ROADMAP.md
│   │   └── planning-adversarial/
│   │       ├── corrupt-frontmatter.md
│   │       ├── unclosed-fence.md
│   │       └── cyclic-dependencies.md
│   └── helpers/
│       ├── test-env.ts
│       └── mock-bridge.ts
```

---

## The Six Test-Rigor Contracts (Inherited from GSD Core ADR 456)

Every test written for `gsd-viz` must satisfy the six core testing contracts established in ADR 456:

### 1. Exercise Real Code, Not Source or Output Text
- Never `readFileSync` a source file to verify that a function or string exists.
- Call exported functions, invoke CLI commands with structured `--json` output, and assert on structured properties.
- **Compliant:**
  ```typescript
  import { parseRoadmapDocument } from '../src/parsers/roadmap-parser';

  const doc = parseRoadmapDocument(sampleRoadmapMarkdown);
  expect(doc.phases).toHaveLength(3);
  expect(doc.phases[0].id).toBe('01');
  ```
- **Non-compliant:**
  ```typescript
  const rawCode = fs.readFileSync('./src/parsers/roadmap-parser.ts', 'utf8');
  assert(rawCode.includes('phases')); // Never do this!
  ```

### 2. No Vacuous-Truth Assertions
- Assertions must be capable of failing given a plausible defect in the code under test.
- Do not assert `assert(true)` or `expect(result !== undefined).toBe(true)` when `result` is unconditionally returned.
- Assert on specific calculated values, arrays, and properties.

### 3. No Pass-Always Tests
- A test that passes whether the feature is working or broken provides false confidence.
- Practice TDD: run the test against an empty stub to verify it fails red before implementing the green path.
- Mutation testing with Stryker is used to prove tests kill mutants in covered paths.

### 4. Test the Claimed Path
- If a test claims "renders wave DAG in topological order", the test must evaluate the topological sorting and node hierarchy, not just verify that a `<div>` exists.

### 5. Complete and Scoped Mocks
- Mock only external boundaries: filesystem I/O, process execution (`child_process.spawn`), and network requests.
- Never mock internal visualizer business logic, graph algorithms, or state transition rules.

### 6. Counter-Tests for Negative Space & Degraded Verdicts
- For every happy path, test hostile, empty, and malformed inputs:
  - Missing `.planning/STATE.md` file.
  - Corrupt or invalid YAML frontmatter.
  - Cycle in phase dependency declarations.
- **Assert Degraded Verdicts:** When testing error paths or fallbacks, assert the specific degraded structure/error code returned, not merely "does not throw".
  ```typescript
  test('returns degraded unparseable verdict on corrupt frontmatter', () => {
    const verdict = parseStateFrontmatter('--- : invalid yaml');
    expect(verdict.status).toBe('unparseable');
    expect(verdict.error).toBe('YAML_SYNTAX_ERROR');
  });
  ```

---

## Concurrency & Time Testing: The Clock Seam Pattern

Per ADR 456, real OS scheduler races or wall-clock timing comparisons are prohibited in tests. They flake on loaded CI runners.

### Strict Rules:
1. **No Magic Sleep:** Banned `setTimeout`, `sleep`, or `delay` inside test bodies.
2. **No Elapsed-Time Assertions:** Never assert `Date.now() - start < 100` or use `performance.now()` in assertions.
3. **Deterministic Timers:** Use `mock.timers` or fake timers (`vi.useFakeTimers()`) to advance time deterministically:
   ```typescript
   test('polling debounces updates accurately', () => {
     vi.useFakeTimers();
     const callback = vi.fn();
     const watcher = createWatcher({ debounceMs: 300, onUpdate: callback });

     watcher.trigger();
     expect(callback).not.toHaveBeenCalled();

     vi.advanceTimersByTime(301);
     expect(callback).toHaveBeenCalledTimes(1);

     vi.useRealTimers();
   });
   ```

### Named Timeout Constants
Never write ad-hoc timeout numbers (`timeoutMs: 15000` or `setTimeout(..., 5000)`). Define or import named constants with explicit headroom:
```typescript
import { CLI_COMMAND_TIMEOUT_MS, UI_RENDER_SETTLE_MS } from '../src/constants/timeouts';

const result = await runGsdTools(['phase', 'list'], { timeoutMs: CLI_COMMAND_TIMEOUT_MS });
```

---

## Mocking & Fixture Patterns for `gsd-core`

When testing the visualizer's integration with `gsd-core`, test against real and synthetic GSD artifacts:

### 1. In-Memory Filesystem & Temp Fixtures
- For file reading tests, use temporary directory fixtures cleaned up reliably in `afterEach` hooks:
  ```typescript
  import { makeTempDir, removeTempDir } from '../tests/helpers/fs-helpers';

  describe('Planning Ingestion', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = makeTempDir('gsd-viz-test-');
    });

    afterEach(() => {
      removeTempDir(tempDir);
    });

    test('ingests valid STATE.md and ROADMAP.md', async () => {
      fs.writeFileSync(path.join(tempDir, 'STATE.md'), validStateContent, 'utf8');
      const state = await ingestProjectState(tempDir);
      expect(state.currentPhase).toBe('01');
    });
  });
  ```

### 2. Mocking CLI Bridge Invocations
When isolating UI components from actual CLI process spawns, mock the CLI bridge interface with deterministic fixture data:
```typescript
export const mockGsdToolsRunner = {
  run: vi.fn().mockResolvedValue({
    exitCode: 0,
    json: {
      ok: true,
      phases: [
        { id: '01', name: 'Scaffolding', status: 'complete' },
        { id: '02', name: 'UI Components', status: 'in_progress' },
      ],
    },
  }),
};
```

---

## Property-Based & Adversarial Testing

Critical parsing functions (such as parsing frontmatter, phase ID grammars, or dependency wave resolution) must include property-based tests using `fast-check` (`fc`):

```typescript
import fc from 'fast-check';
import { parsePhaseId, renderPhaseId } from '../src/parsers/phase-id';

test('property: phase ID parse and render are bijective round-trips', () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 999 }), (phaseNum) => {
      const formatted = String(phaseNum).padStart(2, '0');
      const parsed = parsePhaseId(formatted);
      expect(parsed).not.toBeNull();
      expect(renderPhaseId(parsed!)).toBe(formatted);
    })
  );
});
```

---

## UI & Visualizer Component Testing

### Testing Component Behavior (Testing Library)
- Test user interactions and accessibility roles, not React internal state or CSS class names:
  ```tsx
  import { render, screen, fireEvent } from '@testing-library/react';
  import { PhaseCard } from '../src/components/PhaseCard';

  test('calls onSelect when phase card is clicked', () => {
    const handleSelect = vi.fn();
    render(
      <PhaseCard
        id="01"
        name="Architecture Setup"
        status="complete"
        onSelect={handleSelect}
      />
    );

    const button = screen.getByRole('button', { name: /Architecture Setup/i });
    fireEvent.click(button);

    expect(handleSelect).toHaveBeenCalledWith('01');
  });
  ```

### Visual Regression & DAG Layout Verification
- For graph visualizers (e.g. DAG representations of phase dependencies), assert on node presence, connection edges, and layout coordinates or topological constraints rather than exact pixel rendering.

---

## Coverage Benchmarks & Quality Gates

`gsd-viz` enforces rigorous test coverage standards matching `gsd-core`:
- **Line Coverage Minimum:** 70% floor across core parsers, adapters, and graph engines.
- **Branch Coverage Minimum:** 60% floor.
- **Stryker Mutation Score:** ≥ 80% on logic-dense modules (parsers, DAG computation, gate evaluation).
- **Zero Linter Warnings:** `npm run lint` must pass with 0 warnings.
- **PR Gate:** All unit tests and property tests must pass across Node 24+ and supported OS environments (Linux, macOS, Windows).

---

*Testing analysis: 2026-11-10*
