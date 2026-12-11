import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { Plan } from '@gsd-viz/shared';
import {
  getColumnsForGrouping,
  groupPlansIntoColumns,
  planToKanbanItem,
} from '../src/components/temporal/kanban/types.ts';

describe('Kanban Grouping Utilities', () => {
  const samplePlans: Plan[] = [
    {
      id: '01-01',
      phase: '01',
      plan: 1,
      wave: 1,
      depends_on: [],
      requirements: ['REQ-01'],
      files_modified: [],
      status: 'completed',
      objective: 'Core architecture setup',
      tasks: [
        { name: 't1', type: 'auto', status: 'completed', files: [] },
        { name: 't2', type: 'auto', status: 'completed', files: [] },
      ],
    },
    {
      id: '01-02',
      phase: '01',
      plan: 2,
      wave: 2,
      depends_on: ['01-01'],
      requirements: ['REQ-02'],
      files_modified: [],
      status: 'in-progress',
      objective: 'API integration layer',
      tasks: [
        { name: 't1', type: 'auto', status: 'completed', files: [] },
        { name: 't2', type: 'auto', status: 'pending', files: [] },
      ],
    },
    {
      id: '01-03',
      phase: '01',
      plan: 3,
      wave: 2,
      depends_on: ['01-01'],
      requirements: ['REQ-03'],
      files_modified: [],
      status: 'blocked',
      objective: 'Database schema migration',
      tasks: [
        { name: 't1', type: 'auto', status: 'pending', files: [] },
      ],
    },
    {
      id: '01-04',
      phase: '01',
      plan: 4,
      wave: 3,
      depends_on: ['01-02', '01-03'],
      requirements: ['REQ-04'],
      files_modified: [],
      status: 'planned',
      objective: 'Client Dashboard UI',
      tasks: [
        { name: 't1', type: 'auto', status: 'pending', files: [] },
        { name: 't2', type: 'auto', status: 'pending', files: [] },
      ],
    },
  ];

  test('planToKanbanItem constructs correct document path and summary metrics', () => {
    const item = planToKanbanItem(samplePlans[0], '01-foundation');
    assert.equal(item.id, '01-01');
    assert.equal(item.planId, '01-01');
    assert.equal(item.wave, 1);
    assert.equal(item.status, 'completed');
    assert.equal(item.taskCount, 2);
    assert.equal(item.completedTaskCount, 2);
    assert.equal(item.planPath, '.planning/phases/01/01-01-PLAN.md');
    assert.deepEqual(item.requirements, ['REQ-01']);
  });

  test('phase-status grouping partitions plans into planned, in-progress, blocked, and completed columns', () => {
    const cols = getColumnsForGrouping('phase-status', samplePlans);
    assert.deepEqual(
      cols.map((c) => c.id),
      ['planned', 'in-progress', 'blocked', 'completed']
    );

    const grouped = groupPlansIntoColumns('phase-status', samplePlans, '01-foundation');
    assert.equal(grouped['completed'].length, 1);
    assert.equal(grouped['completed'][0].id, '01-01');

    assert.equal(grouped['in-progress'].length, 1);
    assert.equal(grouped['in-progress'][0].id, '01-02');

    assert.equal(grouped['blocked'].length, 1);
    assert.equal(grouped['blocked'][0].id, '01-03');

    assert.equal(grouped['planned'].length, 1);
    assert.equal(grouped['planned'][0].id, '01-04');
  });

  test('wave grouping dynamically detects distinct wave numbers and distributes plans', () => {
    const cols = getColumnsForGrouping('wave', samplePlans);
    assert.deepEqual(
      cols.map((c) => c.id),
      ['wave-1', 'wave-2', 'wave-3']
    );

    const grouped = groupPlansIntoColumns('wave', samplePlans, '01-foundation');
    assert.equal(grouped['wave-1'].length, 1);
    assert.equal(grouped['wave-1'][0].id, '01-01');

    assert.equal(grouped['wave-2'].length, 2);
    assert.deepEqual(
      grouped['wave-2'].map((i) => i.id),
      ['01-02', '01-03']
    );

    assert.equal(grouped['wave-3'].length, 1);
    assert.equal(grouped['wave-3'][0].id, '01-04');
  });

  test('task-lifecycle grouping organizes plans by task completion progress', () => {
    const cols = getColumnsForGrouping('task-lifecycle', samplePlans);
    assert.deepEqual(
      cols.map((c) => c.id),
      ['not-started', 'in-flight', 'done']
    );

    const grouped = groupPlansIntoColumns('task-lifecycle', samplePlans, '01-foundation');
    assert.equal(grouped['done'].length, 1);
    assert.equal(grouped['done'][0].id, '01-01');

    assert.equal(grouped['in-flight'].length, 1);
    assert.equal(grouped['in-flight'][0].id, '01-02');

    assert.equal(grouped['not-started'].length, 2);
    assert.deepEqual(
      grouped['not-started'].map((i) => i.id),
      ['01-03', '01-04']
    );
  });

  test('simulatedStatuses override disk status without mutating input plan objects', () => {
    const simulated = { '01-04': 'in-progress' as const };
    const grouped = groupPlansIntoColumns('phase-status', samplePlans, '01-foundation', simulated);

    assert.equal(grouped['in-progress'].length, 2);
    assert.ok(grouped['in-progress'].some((i) => i.id === '01-04'));
    assert.equal(grouped['planned'].length, 0);

    // Ensure original samplePlan was untouched
    assert.equal(samplePlans[3].status, 'planned');
  });
});
