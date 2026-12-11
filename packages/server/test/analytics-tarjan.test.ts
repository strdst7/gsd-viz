import { describe, it } from 'node:test';
import assert from 'node:assert';
import { detectDependencyCycles } from '../src/analytics/tarjan-cycle.js';
import type { DependencyEdge } from '@gsd-viz/shared';

describe('Tarjan SCC cycle detection', () => {
  it('returns no anomalies for empty graph and acyclic DAG', () => {
    // Empty graph
    const emptyAnomalies = detectDependencyCycles([], []);
    assert.strictEqual(emptyAnomalies.length, 0);

    // Acyclic DAG: A -> B -> C, A -> C
    const dagNodes = ['A', 'B', 'C'];
    const dagEdges: DependencyEdge[] = [
      { from: 'A', to: 'B', type: 'BLOCKS' },
      { from: 'B', to: 'C', type: 'BLOCKS' },
      { from: 'A', to: 'C', type: 'BLOCKS' },
    ];
    const dagAnomalies = detectDependencyCycles(dagNodes, dagEdges);
    assert.strictEqual(dagAnomalies.length, 0);
  });

  it('detects 2-node cycle (A -> B -> A) correctly with sequence', () => {
    const nodes = ['A', 'B', 'C'];
    const edges: DependencyEdge[] = [
      { from: 'A', to: 'B', type: 'BLOCKS' },
      { from: 'B', to: 'A', type: 'BLOCKS' },
      { from: 'B', to: 'C', type: 'BLOCKS' },
    ];

    const anomalies = detectDependencyCycles(nodes, edges);
    assert.strictEqual(anomalies.length, 1);
    const cycle = anomalies[0];
    assert.strictEqual(cycle.type, 'circular_dependency');
    assert.strictEqual(cycle.severity, 'critical');
    assert.deepStrictEqual(cycle.affectedNodes, ['A', 'B']);
    assert.ok(cycle.cyclePath);
    // Cycle path must start and end with the same node and cover both A and B
    assert.strictEqual(cycle.cyclePath[0], cycle.cyclePath[cycle.cyclePath.length - 1]);
    assert.ok(cycle.cyclePath.includes('A') && cycle.cyclePath.includes('B'));
  });

  it('detects 3-node cycle (A -> B -> C -> A) with exact path sequence', () => {
    const nodes = ['A', 'B', 'C'];
    const edges: DependencyEdge[] = [
      { from: 'A', to: 'B', type: 'BLOCKS' },
      { from: 'B', to: 'C', type: 'BLOCKS' },
      { from: 'C', to: 'A', type: 'BLOCKS' },
    ];

    const anomalies = detectDependencyCycles(nodes, edges);
    assert.strictEqual(anomalies.length, 1);
    const cycle = anomalies[0];
    assert.strictEqual(cycle.type, 'circular_dependency');
    assert.strictEqual(cycle.severity, 'critical');
    assert.deepStrictEqual(cycle.affectedNodes, ['A', 'B', 'C']);
    assert.ok(cycle.cyclePath);
    assert.strictEqual(cycle.cyclePath.length, 4);
    assert.strictEqual(cycle.cyclePath[0], cycle.cyclePath[3]);
  });

  it('detects disjoint cycles in separate phases independently', () => {
    const nodes = ['01-01', '01-02', '02-01', '02-02'];
    const edges: DependencyEdge[] = [
      // Phase 1 cycle
      { from: '01-01', to: '01-02', type: 'BLOCKS' },
      { from: '01-02', to: '01-01', type: 'BLOCKS' },
      // Phase 2 cycle
      { from: '02-01', to: '02-02', type: 'BLOCKS' },
      { from: '02-02', to: '02-01', type: 'BLOCKS' },
    ];

    const anomalies = detectDependencyCycles(nodes, edges);
    assert.strictEqual(anomalies.length, 2);
    const affectedSets = anomalies.map((a) => a.affectedNodes.join(','));
    assert.ok(affectedSets.includes('01-01,01-02'));
    assert.ok(affectedSets.includes('02-01,02-02'));
  });

  it('filters informational REFERENCES edges and does NOT trigger false cycle anomalies', () => {
    // A BLOCKS B, but B only REFERENCES A (cross-reference, non-blocking)
    const nodes = ['01-01', '01-02'];
    const edges: DependencyEdge[] = [
      { from: '01-01', to: '01-02', type: 'BLOCKS' },
      { from: '01-02', to: '01-01', type: 'REFERENCES' },
    ];

    const anomalies = detectDependencyCycles(nodes, edges);
    assert.strictEqual(anomalies.length, 0);
  });

  it('detects self-loop circular dependency', () => {
    const nodes = ['03-01'];
    const edges: DependencyEdge[] = [
      { from: '03-01', to: '03-01', type: 'BLOCKS' },
    ];

    const anomalies = detectDependencyCycles(nodes, edges);
    assert.strictEqual(anomalies.length, 1);
    assert.deepStrictEqual(anomalies[0].affectedNodes, ['03-01']);
    assert.deepStrictEqual(anomalies[0].cyclePath, ['03-01', '03-01']);
  });

  it('enforces maximum node threshold bound (mitigation T-06-01)', () => {
    const excessiveNodes = Array.from({ length: 15 }, (_, i) => `node-${i}`);
    assert.throws(
      () => detectDependencyCycles(excessiveNodes, [], { maxNodes: 10 }),
      /exceeds maximum allowed node threshold/
    );
  });

  it('buildGraphFromSnapshot and runStructuralAudits integrate cycle and orphan detection', async () => {
    const { buildGraphFromSnapshot, runStructuralAudits } = await import('../src/analytics/graph-builder.js');
    const cyclicSnapshot = {
      workspaceRoot: '/test',
      projectName: 'test',
      lastUpdated: new Date().toISOString(),
      milestones: [],
      requirements: [{ id: 'REQ-01', title: 'Auth' }],
      phases: [
        {
          number: 1,
          name: 'Phase 1',
          slug: '01-auth',
          status: 'in-progress' as const,
          requirements: ['REQ-01'],
          plans: [
            {
              id: '01-01',
              phase: '01',
              plan: '01',
              wave: 1,
              depends_on: ['01-02'],
              requirements: ['REQ-01'],
              files_modified: [],
              tasks: [],
              status: 'in-progress' as const,
            },
            {
              id: '01-02',
              phase: '01',
              plan: '02',
              wave: 1,
              depends_on: ['01-01'],
              requirements: ['REQ-01'],
              files_modified: [],
              tasks: [],
              status: 'planned' as const,
            },
          ],
        },
      ],
      state: {
        activePhase: '01',
        activePlan: '01',
        decisions: [],
        blockers: [],
        metrics: {
          totalPhases: 1,
          completedPhases: 0,
          totalPlans: 2,
          completedPlans: 0,
          totalRequirements: 1,
          completedRequirements: 0,
          percentComplete: 0,
        },
      },
    };

    const graph = buildGraphFromSnapshot(cyclicSnapshot);
    assert.ok(graph.nodes.includes('01-01'));
    assert.ok(graph.nodes.includes('01-02'));
    assert.strictEqual(graph.edges.length, 2);
    assert.ok(graph.edges.every((e) => e.type === 'BLOCKS'));

    const anomalies = runStructuralAudits(cyclicSnapshot);
    const cycle = anomalies.find((a) => a.type === 'circular_dependency');
    assert.ok(cycle);
    assert.strictEqual(cycle.severity, 'critical');
    assert.deepStrictEqual(cycle.affectedNodes, ['01-01', '01-02']);
  });
});
