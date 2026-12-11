import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  transformSnapshotToG6,
  generateMockMacroProject,
  sanitizeDocumentPath,
  STATUS_COLORS,
} from '../src/components/graph/macro/g6-adapter.ts';
import type { ProjectSnapshot } from '@gsd-viz/shared';

describe('AntV G6 Whole-Project Macro Adapter', () => {
  it('handles null and empty snapshots gracefully', () => {
    const emptyResult = transformSnapshotToG6(null);
    assert.deepStrictEqual(emptyResult.nodes, []);
    assert.deepStrictEqual(emptyResult.edges, []);
    assert.deepStrictEqual(emptyResult.combos, []);
  });

  it('transforms multi-phase project snapshot into G6 node and edge models', () => {
    const snapshot: ProjectSnapshot = {
      workspaceRoot: '/mock',
      projectName: 'Test Project',
      milestones: [],
      phases: [
        {
          number: 1,
          name: 'Core Engine',
          slug: '01-core',
          status: 'completed',
          requirements: ['REQ-01'],
          plans: [
            {
              id: '01-01',
              phase: '01-core',
              plan: 1,
              wave: 1,
              depends_on: [],
              requirements: ['REQ-01'],
              files_modified: ['index.ts'],
              tasks: [{ name: 'Init', type: 'auto', status: 'completed', files: [] }],
              status: 'completed',
              objective: 'Setup core architecture',
            },
            {
              id: '01-02',
              phase: '01-core',
              plan: 2,
              wave: 2,
              depends_on: ['01-01'],
              requirements: ['REQ-01'],
              files_modified: ['runner.ts'],
              tasks: [{ name: 'Run', type: 'auto', status: 'completed', files: [] }],
              status: 'completed',
              objective: 'Setup runner',
            },
          ],
        },
        {
          number: 2,
          name: 'Macro Visualizer',
          slug: '02-macro',
          status: 'in-progress',
          requirements: ['REQ-02'],
          plans: [
            {
              id: '02-01',
              phase: '02-macro',
              plan: 1,
              wave: 1,
              depends_on: ['01-02'],
              requirements: ['REQ-02'],
              files_modified: ['macro.ts'],
              tasks: [{ name: 'Render', type: 'auto', status: 'pending', files: [] }],
              status: 'in-progress',
              objective: 'Build G6 canvas',
            },
          ],
        },
      ],
      requirements: [],
      state: {
        activePhase: '02-macro',
        activePlan: '02-01',
        decisions: [],
        blockers: [],
        metrics: {
          totalPhases: 2,
          completedPhases: 1,
          totalPlans: 3,
          completedPlans: 2,
          totalRequirements: 2,
          completedRequirements: 1,
          percentComplete: 66,
        },
      },
      lastUpdated: new Date().toISOString(),
    };

    const g6Data = transformSnapshotToG6(snapshot);

    assert.strictEqual(g6Data.nodes.length, 3);
    assert.strictEqual(g6Data.edges.length, 2);
    assert.strictEqual(g6Data.combos?.length, 2);

    // Verify node styling and metadata
    const plan01 = g6Data.nodes.find((n) => n.id === '01-01');
    assert.ok(plan01);
    assert.strictEqual(plan01.data.status, 'completed');
    assert.strictEqual(plan01.style?.fill, STATUS_COLORS.completed.fill);
    assert.strictEqual(plan01.combo, 'combo-01-core');

    const plan0201 = g6Data.nodes.find((n) => n.id === '02-01');
    assert.ok(plan0201);
    assert.strictEqual(plan0201.data.status, 'in-progress');
    assert.strictEqual(plan0201.style?.fill, STATUS_COLORS['in-progress'].fill);

    // Verify cross-phase edge creation
    const crossEdge = g6Data.edges.find((e) => e.source === '01-02' && e.target === '02-01');
    assert.ok(crossEdge);
    assert.strictEqual(crossEdge.data?.dependencyType, 'plan');
  });

  it('safely filters invalid and missing dependency references', () => {
    const snapshot: ProjectSnapshot = {
      workspaceRoot: '/mock',
      projectName: 'Test',
      milestones: [],
      phases: [
        {
          number: 1,
          name: 'P1',
          slug: 'p1',
          status: 'planned',
          requirements: [],
          plans: [
            {
              id: 'p1-01',
              phase: 'p1',
              plan: 1,
              wave: 1,
              depends_on: ['non-existent-plan-99'],
              requirements: [],
              files_modified: [],
              tasks: [],
              status: 'planned',
            },
          ],
        },
      ],
      requirements: [],
      state: {
        activePhase: null,
        activePlan: null,
        decisions: [],
        blockers: [],
        metrics: {
          totalPhases: 1,
          completedPhases: 0,
          totalPlans: 1,
          completedPlans: 0,
          totalRequirements: 0,
          completedRequirements: 0,
          percentComplete: 0,
        },
      },
      lastUpdated: new Date().toISOString(),
    };

    const g6Data = transformSnapshotToG6(snapshot);
    assert.strictEqual(g6Data.nodes.length, 1);
    // Edge targeting non-existent node should not be created
    assert.strictEqual(g6Data.edges.length, 0);
  });

  it('generates synthetic projects with >250 nodes for performance validation', () => {
    const mockSnapshot = generateMockMacroProject(320);
    const g6Data = transformSnapshotToG6(mockSnapshot);

    assert.ok(g6Data.nodes.length >= 300, `Expected >= 300 nodes, got ${g6Data.nodes.length}`);
    assert.ok(g6Data.edges.length > 200, `Expected > 200 edges, got ${g6Data.edges.length}`);
    assert.ok(g6Data.combos && g6Data.combos.length > 5);
  });

  it('sanitizes document paths to prevent directory traversal (T-04-06)', () => {
    assert.strictEqual(sanitizeDocumentPath('../secret/pwd.txt'), null);
    assert.strictEqual(sanitizeDocumentPath('/etc/passwd'), null);
    assert.strictEqual(sanitizeDocumentPath('..\\windows\\system32'), null);
    assert.strictEqual(
      sanitizeDocumentPath('.planning/phases/01-core/01-01-PLAN.md'),
      '.planning/phases/01-core/01-01-PLAN.md'
    );
  });
});
