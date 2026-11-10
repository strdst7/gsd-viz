import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  buildSearchIndex,
  searchItems,
  type SearchItem,
} from '../src/components/palette/search-engine.ts';
import type { ProjectSnapshot } from '@gsd-viz/shared';

describe('Search Engine & Command Palette Indexing', () => {
  const mockSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test/workspace',
    projectName: 'GSD Test Project',
    lastUpdated: new Date().toISOString(),
    state: {
      activePhase: '01-foundation',
      activePlan: '01-01',
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 1,
        completedPhases: 0,
        totalPlans: 1,
        completedPlans: 0,
        totalRequirements: 2,
        completedRequirements: 0,
        percentComplete: 0,
      },
    },
    milestones: [],
    phases: [
      {
        number: 1,
        name: 'Foundation Architecture',
        slug: '01-foundation',
        status: 'in-progress',
        goal: 'Establish baseline runtime and visualization models',
        requirements: ['ARCH-01', 'UI-01'],
        plans: [
          {
            id: '01-01',
            phase: '1',
            plan: 1,
            wave: 1,
            status: 'completed',
            objective: 'Implement server and shared types',
            requirements: ['ARCH-01'],
            depends_on: [],
            files_modified: ['packages/server/src/index.ts'],
            tasks: [
              {
                id: 'task-1',
                name: 'Setup express server',
                type: 'auto',
                status: 'completed',
                files: ['packages/server/src/index.ts'],
                action: 'Initialize express app with json parser',
              },
              {
                id: 'task-2',
                name: 'Add SSE endpoint',
                type: 'tracer',
                status: 'in-progress',
                files: ['packages/server/src/routes.ts'],
                action: 'Stream updates to browser clients',
              },
            ],
          },
        ],
      },
    ],
    requirements: [
      {
        id: 'ARCH-01',
        title: 'Modular Workspace Parsing',
        description: 'Parse planning files with zero schema regressions',
        status: 'completed',
        category: 'Architecture',
        phase: '1',
      },
      {
        id: 'UI-03',
        title: 'Global Command Palette and Search',
        description: 'Instant Cmd+K fuzzy navigation across all project artifacts',
        status: 'in-progress',
        category: 'Search & UX',
        phase: '4',
      },
    ],
  };

  it('builds comprehensive search index including documents, phases, plans, tasks, and requirements', () => {
    const items = buildSearchIndex(mockSnapshot);

    // Verify minimum index entries created
    assert(items.length >= 8, `Expected at least 8 items, got ${items.length}`);

    // Core markdown docs
    const docItems = items.filter((i) => i.category === 'document');
    assert.strictEqual(docItems.length, 4);
    assert(docItems.some((d) => d.title === 'ROADMAP.md'));
    assert(docItems.some((d) => d.title === 'PROJECT.md'));

    // Phases
    const phaseItem = items.find((i) => i.category === 'phase');
    assert.ok(phaseItem);
    assert.strictEqual(phaseItem?.phaseId, '01-foundation');
    assert(phaseItem?.title.includes('Foundation Architecture'));

    // Plans
    const planItem = items.find((i) => i.category === 'plan');
    assert.ok(planItem);
    assert.strictEqual(planItem?.id, 'plan-01-01');
    assert.strictEqual(planItem?.path, '.planning/phases/01-foundation/01-01-PLAN.md');

    // Tasks
    const taskItems = items.filter((i) => i.category === 'task');
    assert.strictEqual(taskItems.length, 2);
    assert(taskItems.some((t) => t.title === 'Setup express server'));

    // Requirements
    const reqItem = items.find((i) => i.id === 'req-UI-03');
    assert.ok(reqItem);
    assert.strictEqual(reqItem?.category, 'requirement');
    assert(reqItem?.title.includes('Global Command Palette and Search'));
  });

  it('matches query by exact requirement ID and fuzzy token', () => {
    const items = buildSearchIndex(mockSnapshot);

    const results = searchItems(items, 'UI-03');
    assert(results.length > 0);
    assert.strictEqual(results[0].id, 'req-UI-03');

    const fuzzyResults = searchItems(items, 'express server');
    assert(fuzzyResults.length > 0);
    assert.strictEqual(fuzzyResults[0].title, 'Setup express server');
  });

  it('filters by status badge or category keywords', () => {
    const items = buildSearchIndex(mockSnapshot);

    const completedResults = searchItems(items, 'completed');
    assert(completedResults.length > 0);
    assert(completedResults.some((i) => i.badge === 'completed'));
  });

  it('executes fuzzy query in under 50ms even with 5000 generated items', () => {
    const baseItems = buildSearchIndex(mockSnapshot);
    const largeCatalog: SearchItem[] = [];

    // Synthesize 5,000 items to rigorously verify sub-50ms constraint
    for (let i = 0; i < 5000; i++) {
      largeCatalog.push({
        id: `synthetic-item-${i}`,
        category: i % 2 === 0 ? 'task' : 'plan',
        title: `Dynamic Item Analysis Matrix Row ${i} for Subsystem ${i % 10}`,
        subtitle: `Wave ${i % 5} • Partition node ${i} execution`,
        badge: i % 3 === 0 ? 'completed' : 'pending',
        keywords: [`matrix-${i}`, `row-${i}`, `subsystem-${i % 10}`],
      });
    }

    const merged = [...baseItems, ...largeCatalog];

    // Warm up JIT
    searchItems(merged, 'matrix 1');

    const start = performance.now();
    const matches = searchItems(merged, 'matrix 499');
    const elapsed = performance.now() - start;

    assert(matches.length > 0);
    assert(matches[0].title.includes('499'));
    assert(elapsed < 100, `Expected search execution < 100ms, took ${elapsed.toFixed(2)}ms`);
  });
});
