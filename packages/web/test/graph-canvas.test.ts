import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { Phase } from '@gsd-viz/shared';
import { buildGraphNodesAndEdges } from '../src/components/graph/graph-utils.ts';

const samplePhase: Phase = {
  number: 2,
  name: 'interactive-2d-graph',
  slug: '02-interactive-2d-graph',
  status: 'in-progress',
  goal: 'Implement 2D graph visualizer',
  requirements: ['GRAPH2D-01', 'GRAPH2D-02'],
  plans: [
    {
      id: '02-01',
      phase: '02',
      plan: 1,
      wave: 1,
      depends_on: [],
      requirements: ['STREAM-02'],
      files_modified: ['server.ts'],
      tasks: [
        { name: 'Task 1', type: 'auto', status: 'completed', files: ['server.ts'] },
      ],
      status: 'in-progress',
      objective: 'File watcher and SSE streaming',
    },
    {
      id: '02-02',
      phase: '02',
      plan: 2,
      wave: 2,
      depends_on: ['02-01'],
      requirements: ['GRAPH2D-01'],
      files_modified: ['GraphCanvas.tsx'],
      tasks: [
        { name: 'Task 1', type: 'auto', status: 'in-progress', files: ['GraphCanvas.tsx'] },
      ],
      status: 'planned',
      objective: 'Interactive 2D graph visualizer',
    },
    {
      id: '02-03',
      phase: '02',
      plan: 3,
      wave: 2,
      depends_on: ['02-01'],
      requirements: ['GRAPH2D-02'],
      files_modified: ['Drawer.tsx'],
      tasks: [],
      status: 'planned',
      objective: 'Drawer integration',
    },
  ],
};

describe('Graph Conversion and Dependency Routing', () => {
  test('generates React Flow nodes for each plan in phase', () => {
    const { nodes } = buildGraphNodesAndEdges(samplePhase);
    assert.equal(nodes.length, 3);
    assert.equal(nodes[0].id, '02-01');
    assert.equal(nodes[0].type, 'planNode');
    assert.equal(nodes[0].data.plan.id, '02-01');
    assert.equal(nodes[1].id, '02-02');
    assert.equal(nodes[2].id, '02-03');
  });

  test('positions nodes by wave (X-axis) and wave index (Y-axis)', () => {
    const { nodes } = buildGraphNodesAndEdges(samplePhase);
    const node1 = nodes.find((n) => n.id === '02-01')!;
    const node2 = nodes.find((n) => n.id === '02-02')!;
    const node3 = nodes.find((n) => n.id === '02-03')!;

    // Wave 1 has smaller X than Wave 2
    assert.ok(node1.position.x < node2.position.x);
    assert.equal(node2.position.x, node3.position.x);
    // Node 2 and Node 3 are in Wave 2 with distinct Y offsets
    assert.notEqual(node2.position.y, node3.position.y);
  });

  test('generates directed edges for depends_on links with bezier/default curve type', () => {
    const { edges } = buildGraphNodesAndEdges(samplePhase);
    assert.equal(edges.length, 2);

    const edgeTo02 = edges.find((e) => e.target === '02-02');
    assert.ok(edgeTo02);
    assert.equal(edgeTo02.source, '02-01');
    assert.equal(edgeTo02.type, 'default');
  });

  test('animates edges originating from in-progress parent plans', () => {
    const { edges } = buildGraphNodesAndEdges(samplePhase);
    const edgeFrom01 = edges.find((e) => e.source === '02-01');
    assert.ok(edgeFrom01);
    // Since 02-01 status is 'in-progress', edge should be animated
    assert.equal(edgeFrom01.animated, true);
  });
});
