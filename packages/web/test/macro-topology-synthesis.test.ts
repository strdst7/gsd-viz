import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { transformSnapshotToG6 } from '../src/components/graph/macro/g6-adapter.ts';
import type { ProjectSnapshot } from '@gsd-viz/shared';

describe('Macro Topology Synthesis Engine (Phase 40 REQ-MDAG-01..04)', () => {
  it('synthesizes topological phase and wave corridors when snapshot has zero explicit dependencies', () => {
    const disconnectedSnapshot: ProjectSnapshot = {
      workspaceRoot: '/test',
      projectName: 'Zero Edge Test',
      phases: [
        {
          number: 1,
          name: 'Foundation',
          slug: '01-foundation',
          status: 'completed',
          requirements: [],
          plans: [
            { id: '01-01', phase: '1', plan: 1, wave: 1, depends_on: [], requirements: [], files_modified: [], status: 'completed', tasks: [] },
            { id: '01-02', phase: '1', plan: 2, wave: 2, depends_on: [], requirements: [], files_modified: [], status: 'completed', tasks: [] },
          ],
        },
        {
          number: 2,
          name: 'Execution',
          slug: '02-execution',
          status: 'in-progress',
          requirements: [],
          plans: [
            { id: '02-01', phase: '2', plan: 1, wave: 1, depends_on: [], requirements: [], files_modified: [], status: 'in-progress', tasks: [] },
            { id: '02-02', phase: '2', plan: 2, wave: 2, depends_on: [], requirements: [], files_modified: [], status: 'planned', tasks: [] },
          ],
        },
      ],
      milestones: [],
      requirements: [],
      state: {
        activePhase: null,
        activePlan: null,
        decisions: [],
        blockers: [],
        metrics: {
          totalPhases: 2,
          completedPhases: 1,
          totalPlans: 4,
          completedPlans: 2,
          totalRequirements: 0,
          completedRequirements: 0,
          percentComplete: 50,
        },
      },
      lastUpdated: new Date().toISOString(),
    };

    const g6Data = transformSnapshotToG6(disconnectedSnapshot);

    assert.equal(g6Data.nodes.length, 4, 'Should have 4 plan nodes');
    assert.ok(g6Data.edges.length >= 3, `Expected at least 3 synthesized edges, got ${g6Data.edges.length}`);

    // Verify wave synthesis (01-01 -> 01-02)
    const waveEdge = g6Data.edges.find((e) => e.source === '01-01' && e.target === '01-02');
    assert.ok(waveEdge, 'Must synthesize wave edge between W1 and W2');
    assert.ok(waveEdge.style?.lineDash, 'Synthesized wave edges should have dashed style');

    // Verify phase synthesis (01-02 -> 02-01)
    const phaseEdge = g6Data.edges.find((e) => e.source === '01-02' && e.target === '02-01');
    assert.ok(phaseEdge, 'Must synthesize phase corridor edge between Phase 1 and Phase 2');

    // Verify card node dimensions
    const node = g6Data.nodes[0];
    assert.deepEqual(node.style?.size, [210, 68], 'Node card must match [210, 68] rectangular dimensions');
  });
});
