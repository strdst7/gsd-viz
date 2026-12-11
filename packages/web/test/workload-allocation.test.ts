import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWorkloadMatrix,
  determineTaskAgentType,
  estimateTaskDurationMinutes,
  getCellKey,
  OVERALLOCATION_TASK_THRESHOLD,
} from '../src/components/temporal/workload/allocation.ts';
import type { Plan, Task } from '@gsd-viz/shared';

describe('Workload & Subagent Allocation Matrix Engine', () => {
  test('determines agent roles according to task characteristics and wave', () => {
    const mockPlan: Plan = {
      id: '01-01',
      phase: '01',
      plan: 1,
      wave: 1,
      depends_on: [],
      requirements: [],
      files_modified: [],
      tasks: [],
      status: 'in-progress',
    };

    const tracerTask: Task = {
      name: 'Implement tracer endpoint',
      type: 'tracer',
      status: 'pending',
      files: ['src/api/auth.ts'],
    };
    assert.equal(determineTaskAgentType(tracerTask, 2, mockPlan), 'gsd-executor');

    const checkpointTask: Task = {
      name: 'Human verification checkpoint',
      type: 'checkpoint',
      status: 'pending',
      files: [],
    };
    assert.equal(determineTaskAgentType(checkpointTask, 2, mockPlan), 'gsd-verifier');

    const verifyTask: Task = {
      name: 'Verify test results and build',
      type: 'auto',
      status: 'pending',
      files: [],
    };
    assert.equal(determineTaskAgentType(verifyTask, 2, mockPlan), 'gsd-verifier');

    const researchTaskWave1: Task = {
      name: 'Research existing libraries and discovery audit',
      type: 'auto',
      status: 'pending',
      files: [],
    };
    assert.equal(determineTaskAgentType(researchTaskWave1, 1, mockPlan), 'gsd-project-researcher');

    const planningTask: Task = {
      name: 'Architecture roadmap plan breakdown',
      type: 'auto',
      status: 'pending',
      files: [],
    };
    assert.equal(determineTaskAgentType(planningTask, 1, mockPlan), 'gsd-planner');
  });

  test('estimates task duration in minutes reasonably', () => {
    const checkpointTask: Task = { name: 'gate', type: 'checkpoint', status: 'pending', files: [] };
    assert.equal(estimateTaskDurationMinutes(checkpointTask), 15);

    const tracerTask: Task = { name: 'tracer', type: 'tracer', status: 'pending', files: ['a.ts', 'b.ts'] };
    assert.equal(estimateTaskDurationMinutes(tracerTask), 45);

    const autoTask: Task = { name: 'auto', type: 'auto', status: 'pending', files: ['a.ts', 'b.ts'] };
    assert.equal(estimateTaskDurationMinutes(autoTask), 30); // 20 + 2 * 5
  });

  test('partitions tasks across waves and computes load metrics', () => {
    const plans: Plan[] = [
      {
        id: 'p-01',
        phase: '01',
        plan: 1,
        wave: 1,
        depends_on: [],
        requirements: ['REQ-1'],
        files_modified: [],
        tasks: [
          { name: 'Research dependencies', type: 'auto', status: 'completed', files: [] },
          { name: 'Scaffold project layout', type: 'auto', status: 'completed', files: [] },
        ],
        status: 'completed',
      },
      {
        id: 'p-02',
        phase: '01',
        plan: 2,
        wave: 2,
        depends_on: ['p-01'],
        requirements: ['REQ-2'],
        files_modified: [],
        tasks: [
          { name: 'Build tracer slice', type: 'tracer', status: 'in-progress', files: ['slice.ts'] },
          { name: 'Verify test results', type: 'checkpoint', status: 'pending', files: [] },
        ],
        status: 'in-progress',
      },
    ];

    const matrix = calculateWorkloadMatrix(plans);

    assert.deepEqual(matrix.waves, [1, 2]);
    assert.equal(matrix.totalTasks, 4);

    // Wave 1 researcher cell
    const w1Researcher = matrix.cells.get(getCellKey(1, 'gsd-project-researcher'));
    assert.ok(w1Researcher);
    assert.equal(w1Researcher.taskCount, 1);
    assert.deepEqual(w1Researcher.plans, ['p-01']);

    // Wave 2 executor cell
    const w2Executor = matrix.cells.get(getCellKey(2, 'gsd-executor'));
    assert.ok(w2Executor);
    assert.equal(w2Executor.taskCount, 1);
    assert.deepEqual(w2Executor.plans, ['p-02']);

    // Wave 2 verifier cell
    const w2Verifier = matrix.cells.get(getCellKey(2, 'gsd-verifier'));
    assert.ok(w2Verifier);
    assert.equal(w2Verifier.taskCount, 1);
    assert.deepEqual(w2Verifier.plans, ['p-02']);
  });

  test('flags over-allocation when a cell exceeds the task threshold', () => {
    const heavyTasks: Task[] = Array.from({ length: 5 }).map((_, i) => ({
      name: `Heavy coding task ${i + 1}`,
      type: 'auto',
      status: 'pending',
      files: [`file-${i}.ts`],
    }));

    const plans: Plan[] = [
      {
        id: 'p-heavy',
        phase: '01',
        plan: 1,
        wave: 3,
        depends_on: [],
        requirements: [],
        files_modified: [],
        tasks: heavyTasks,
        status: 'planned',
      },
    ];

    const matrix = calculateWorkloadMatrix(plans);
    const w3Executor = matrix.cells.get(getCellKey(3, 'gsd-executor'));

    assert.ok(w3Executor);
    assert.equal(w3Executor.taskCount, 5);
    assert.ok(w3Executor.taskCount > OVERALLOCATION_TASK_THRESHOLD);
    assert.equal(w3Executor.isOverallocated, true);
    assert.equal(matrix.overallocatedCellsCount, 1);
  });
});
