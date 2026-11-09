import { describe, it } from 'node:test';
import assert from 'node:assert';
import type { ProjectSnapshot } from '@gsd-viz/shared';
import {
  flattenProjectPlans,
  filterAndSortPlans,
  type ListFilterCriteria,
  type ListSortCriteria,
} from '../src/components/views/list/filter-engine.ts';

describe('Tree and List Views - Filter & Flatten Engine', () => {
  const mockSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test/workspace',
    projectName: 'Filter Test Project',
    lastUpdated: new Date().toISOString(),
    state: {
      activePhase: '01-foundation',
      activePlan: '01-01',
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 2,
        completedPhases: 1,
        totalPlans: 3,
        completedPlans: 2,
        totalRequirements: 3,
        completedRequirements: 2,
        percentComplete: 66,
      },
    },
    milestones: [
      {
        id: 'v1.0',
        name: 'Milestone 1',
        status: 'in-progress',
        phases: [],
      },
    ],
    requirements: [
      { id: 'REQ-01', title: 'Requirement 1', status: 'completed' },
      { id: 'REQ-02', title: 'Requirement 2', status: 'pending' },
    ],
    phases: [
      {
        number: 1,
        name: 'Foundation Phase',
        slug: '01-foundation',
        status: 'completed',
        goal: 'Baseline core',
        requirements: ['REQ-01'],
        plans: [
          {
            id: '01-01',
            phase: '1',
            plan: 1,
            wave: 1,
            status: 'completed',
            objective: 'Alpha Server Setup',
            requirements: ['REQ-01'],
            depends_on: [],
            files_modified: ['index.ts'],
            tasks: [
              {
                id: 't-1',
                name: 'Initialize runtime',
                type: 'auto',
                status: 'completed',
                files: [],
              },
              {
                id: 't-2',
                name: 'Verify endpoints',
                type: 'checkpoint',
                status: 'completed',
                files: [],
              },
            ],
          },
          {
            id: '01-02',
            phase: '1',
            plan: 2,
            wave: 2,
            status: 'completed',
            objective: 'Gamma Client Scaffold',
            requirements: ['REQ-01'],
            depends_on: ['01-01'],
            files_modified: ['app.tsx'],
            tasks: [
              {
                id: 't-3',
                name: 'Setup React shell',
                type: 'auto',
                status: 'completed',
                files: [],
              },
            ],
          },
        ],
      },
      {
        number: 2,
        name: 'Dashboard Phase',
        slug: '02-dashboard',
        status: 'in-progress',
        goal: 'Visual layer',
        requirements: ['REQ-02'],
        plans: [
          {
            id: '02-01',
            phase: '2',
            plan: 1,
            wave: 1,
            status: 'in-progress',
            objective: 'Beta Dashboard Grid',
            requirements: ['REQ-02'],
            depends_on: [],
            files_modified: ['dashboard.tsx'],
            tasks: [
              {
                id: 't-4',
                name: 'Render cards',
                type: 'tracer',
                status: 'in-progress',
                files: [],
              },
              {
                id: 't-5',
                name: 'Optimize rerenders',
                type: 'auto',
                status: 'pending',
                files: [],
              },
            ],
          },
        ],
      },
    ],
  };

  it('flattens all plans across all phases with parent metadata and document paths', () => {
    const plans = flattenProjectPlans(mockSnapshot);
    assert.strictEqual(plans.length, 3);

    const plan1 = plans.find((p) => p.id === '01-01');
    assert.ok(plan1);
    assert.strictEqual(plan1.phaseName, 'Foundation Phase');
    assert.strictEqual(plan1.phaseSlug, '01-foundation');
    assert.strictEqual(plan1.documentPath, '.planning/phases/01-foundation/01-01-PLAN.md');
    assert.strictEqual(plan1.tasksCount, 2);
    assert.strictEqual(plan1.completedTasksCount, 2);
  });

  it('filters plans by status facet', () => {
    const plans = flattenProjectPlans(mockSnapshot);
    const filter: ListFilterCriteria = {
      status: 'in-progress',
      wave: 'all',
      phaseId: 'all',
      searchQuery: '',
    };
    const sort: ListSortCriteria = { field: 'id', order: 'asc' };

    const result = filterAndSortPlans(plans, filter, sort);
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].id, '02-01');
  });

  it('filters plans by wave facet', () => {
    const plans = flattenProjectPlans(mockSnapshot);
    const filter: ListFilterCriteria = {
      status: 'all',
      wave: 2,
      phaseId: 'all',
      searchQuery: '',
    };
    const sort: ListSortCriteria = { field: 'id', order: 'asc' };

    const result = filterAndSortPlans(plans, filter, sort);
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].id, '01-02');
  });

  it('filters plans by phase facet', () => {
    const plans = flattenProjectPlans(mockSnapshot);
    const filter: ListFilterCriteria = {
      status: 'all',
      wave: 'all',
      phaseId: '01-foundation',
      searchQuery: '',
    };
    const sort: ListSortCriteria = { field: 'id', order: 'asc' };

    const result = filterAndSortPlans(plans, filter, sort);
    assert.strictEqual(result.length, 2);
    assert.deepStrictEqual(result.map((r) => r.id).sort(), ['01-01', '01-02']);
  });

  it('searches plans by substring safely without RegExp errors (T-04-04)', () => {
    const plans = flattenProjectPlans(mockSnapshot);
    const filter: ListFilterCriteria = {
      status: 'all',
      wave: 'all',
      phaseId: 'all',
      searchQuery: 'Alpha',
    };
    const sort: ListSortCriteria = { field: 'id', order: 'asc' };

    const result = filterAndSortPlans(plans, filter, sort);
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].id, '01-01');

    // Test with special regex characters
    const filterRegexHazard: ListFilterCriteria = {
      status: 'all',
      wave: 'all',
      phaseId: 'all',
      searchQuery: '[.*+?^${}()|]',
    };
    const safeResult = filterAndSortPlans(plans, filterRegexHazard, sort);
    assert.strictEqual(safeResult.length, 0); // Didn't crash, evaluated as literal
  });

  it('sorts plans by title ascending and descending', () => {
    const plans = flattenProjectPlans(mockSnapshot);
    const filter: ListFilterCriteria = {
      status: 'all',
      wave: 'all',
      phaseId: 'all',
      searchQuery: '',
    };

    const asc = filterAndSortPlans(plans, filter, { field: 'title', order: 'asc' });
    assert.deepStrictEqual(asc.map((p) => p.id), ['01-01', '02-01', '01-02']); // Alpha, Beta, Gamma

    const desc = filterAndSortPlans(plans, filter, { field: 'title', order: 'desc' });
    assert.deepStrictEqual(desc.map((p) => p.id), ['01-02', '02-01', '01-01']); // Gamma, Beta, Alpha
  });

  it('sorts plans by wave order', () => {
    const plans = flattenProjectPlans(mockSnapshot);
    const filter: ListFilterCriteria = {
      status: 'all',
      wave: 'all',
      phaseId: 'all',
      searchQuery: '',
    };

    const desc = filterAndSortPlans(plans, filter, { field: 'wave', order: 'desc' });
    assert.strictEqual(desc[0].id, '01-02'); // wave 2 comes first
  });
});
