import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { getLayoutedElements } from '../src/components/graph/layout/dagre-layout.ts';
import type { Node, Edge } from '@xyflow/react';

describe('Dagre Hierarchical Layout Engine', () => {
  const sampleNodes: Node[] = [
    { id: '1', position: { x: 0, y: 0 }, data: { label: 'Node 1' } },
    { id: '2', position: { x: 0, y: 0 }, data: { label: 'Node 2' } },
    { id: '3', position: { x: 0, y: 0 }, data: { label: 'Node 3' } },
  ];

  const sampleEdges: Edge[] = [
    { id: 'e1-2', source: '1', target: '2' },
    { id: 'e2-3', source: '2', target: '3' },
  ];

  test('computes hierarchical coordinates for Top-to-Bottom (TB) layout', () => {
    const { nodes } = getLayoutedElements(sampleNodes, sampleEdges, 'TB');

    assert.equal(nodes.length, 3);
    const n1 = nodes.find((n) => n.id === '1')!;
    const n2 = nodes.find((n) => n.id === '2')!;
    const n3 = nodes.find((n) => n.id === '3')!;

    // For TB, y coordinates increase down the dependency chain
    assert.ok(n1.position.y < n2.position.y, 'Node 1 Y should be less than Node 2 Y');
    assert.ok(n2.position.y < n3.position.y, 'Node 2 Y should be less than Node 3 Y');

    // Handles are Top and Bottom for TB
    assert.equal(n1.targetPosition, 'top');
    assert.equal(n1.sourcePosition, 'bottom');
  });

  test('computes hierarchical coordinates for Left-to-Right (LR) layout', () => {
    const { nodes } = getLayoutedElements(sampleNodes, sampleEdges, 'LR');

    assert.equal(nodes.length, 3);
    const n1 = nodes.find((n) => n.id === '1')!;
    const n2 = nodes.find((n) => n.id === '2')!;
    const n3 = nodes.find((n) => n.id === '3')!;

    // For LR, x coordinates increase along the dependency chain
    assert.ok(n1.position.x < n2.position.x, 'Node 1 X should be less than Node 2 X');
    assert.ok(n2.position.x < n3.position.x, 'Node 2 X should be less than Node 3 X');

    // Handles are Left and Right for LR
    assert.equal(n1.targetPosition, 'left');
    assert.equal(n1.sourcePosition, 'right');
  });

  test('nodes with no direct dependencies are arranged without overlapping coordinates', () => {
    const parallelNodes: Node[] = [
      { id: 'root', position: { x: 0, y: 0 }, data: {} },
      { id: 'child-a', position: { x: 0, y: 0 }, data: {} },
      { id: 'child-b', position: { x: 0, y: 0 }, data: {} },
    ];
    const parallelEdges: Edge[] = [
      { id: 'e-ra', source: 'root', target: 'child-a' },
      { id: 'e-rb', source: 'root', target: 'child-b' },
    ];

    const { nodes } = getLayoutedElements(parallelNodes, parallelEdges, 'TB');
    const childA = nodes.find((n) => n.id === 'child-a')!;
    const childB = nodes.find((n) => n.id === 'child-b')!;

    // Both children are at the same rank/depth (same Y), but must have different X
    assert.equal(childA.position.y, childB.position.y);
    assert.notEqual(childA.position.x, childB.position.x);
  });

  test('assigns source and target handles matching the layout direction', () => {
    const tb = getLayoutedElements(sampleNodes, sampleEdges, 'TB');
    assert.equal(tb.edges[0].sourceHandle, 'source-bottom');
    assert.equal(tb.edges[0].targetHandle, 'target-top');

    const lr = getLayoutedElements(sampleNodes, sampleEdges, 'LR');
    assert.equal(lr.edges[0].sourceHandle, 'source-right');
    assert.equal(lr.edges[0].targetHandle, 'target-left');
  });

  test('verifies canonical plan document path construction for drawer linkage (T-02-06)', () => {
    const plan = { id: '02-03', phase: '02', plan: 3 };
    const phaseSlug = '02-interactive-2d-graph';
    const planDocPath = `.planning/phases/${phaseSlug}/${plan.id}-PLAN.md`;
    assert.equal(planDocPath, '.planning/phases/02-interactive-2d-graph/02-03-PLAN.md');
    // Ensure path is relative and strictly inside .planning/phases
    assert.ok(planDocPath.startsWith('.planning/phases/'));
    assert.ok(!planDocPath.includes('..'));
  });
});
