import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { DependencyEdge } from '@gsd-viz/shared';
import {
  computeBetweennessCentrality,
  computeBrandesMetrics,
  identifyBottlenecks,
} from '../src/analytics/brandes-centrality.js';

describe('Brandes Betweenness Centrality Engine', () => {
  it('1. Linear chain graph (A -> B -> C -> D): middle nodes have highest betweenness', () => {
    // A -> B -> C -> D
    // Paths:
    // A -> B (len 1)
    // A -> C (len 2 via B)
    // A -> D (len 3 via B, C)
    // B -> C (len 1)
    // B -> D (len 2 via C)
    // C -> D (len 1)
    // For node B: lies on A -> C, A -> D (score = 2)
    // For node C: lies on A -> D, B -> D (score = 2)
    // For nodes A, D: endpoints, betweenness = 0
    const nodes = ['A', 'B', 'C', 'D'];
    const edges: DependencyEdge[] = [
      { from: 'A', to: 'B', type: 'BLOCKS' },
      { from: 'B', to: 'C', type: 'BLOCKS' },
      { from: 'C', to: 'D', type: 'BLOCKS' },
    ];

    const result = computeBrandesMetrics(nodes, edges);
    assert.equal(result.rawScores.get('A'), 0);
    assert.equal(result.rawScores.get('D'), 0);
    assert.equal(result.rawScores.get('B'), 2);
    assert.equal(result.rawScores.get('C'), 2);

    // Normalized scores for B and C should be 1.0 (highest)
    assert.equal(result.normalizedScores.get('B'), 1.0);
    assert.equal(result.normalizedScores.get('C'), 1.0);
    assert.equal(result.normalizedScores.get('A'), 0.0);
    assert.equal(result.normalizedScores.get('D'), 0.0);
  });

  it('2. Diamond DAG (A -> B -> D and A -> C -> D): B and C share equal centrality', () => {
    // A -> B -> D
    // A -> C -> D
    // Shortest path A to D has 2 paths: A-B-D and A-C-D.
    // Node B gets 0.5 of the flow from A to D.
    // Node C gets 0.5 of the flow from A to D.
    const nodes = ['A', 'B', 'C', 'D'];
    const edges: DependencyEdge[] = [
      { from: 'A', to: 'B', type: 'BLOCKS' },
      { from: 'A', to: 'C', type: 'BLOCKS' },
      { from: 'B', to: 'D', type: 'BLOCKS' },
      { from: 'C', to: 'D', type: 'BLOCKS' },
    ];

    const result = computeBrandesMetrics(nodes, edges);
    assert.equal(result.rawScores.get('B'), 0.5);
    assert.equal(result.rawScores.get('C'), 0.5);
    assert.equal(result.rawScores.get('A'), 0);
    assert.equal(result.rawScores.get('D'), 0);
    assert.equal(result.normalizedScores.get('B'), 1.0);
    assert.equal(result.normalizedScores.get('C'), 1.0);
  });

  it('3. Chokepoint / Hourglass graph: bridge node connects two subgraphs with highest score', () => {
    // (A1, A2) -> Bridge -> (B1, B2)
    // A1 -> Bridge, A2 -> Bridge
    // Bridge -> B1, Bridge -> B2
    // Shortest paths:
    // A1 to B1 (via Bridge)
    // A1 to B2 (via Bridge)
    // A2 to B1 (via Bridge)
    // A2 to B2 (via Bridge)
    // Bridge has raw score = 4.0! All others = 0.
    const nodes = ['A1', 'A2', 'Bridge', 'B1', 'B2'];
    const edges: DependencyEdge[] = [
      { from: 'A1', to: 'Bridge', type: 'BLOCKS' },
      { from: 'A2', to: 'Bridge', type: 'BLOCKS' },
      { from: 'Bridge', to: 'B1', type: 'BLOCKS' },
      { from: 'Bridge', to: 'B2', type: 'BLOCKS' },
    ];

    const result = computeBrandesMetrics(nodes, edges);
    assert.equal(result.rawScores.get('Bridge'), 4);
    assert.equal(result.rawScores.get('A1'), 0);
    assert.equal(result.rawScores.get('A2'), 0);
    assert.equal(result.rawScores.get('B1'), 0);
    assert.equal(result.rawScores.get('B2'), 0);

    const bottlenecks = identifyBottlenecks(nodes, edges, 0.5);
    assert.equal(bottlenecks.length, 1);
    assert.equal(bottlenecks[0].affectedNodes[0], 'Bridge');
    assert.equal(bottlenecks[0].type, 'bottleneck');
    assert.equal(bottlenecks[0].severity, 'critical'); // normalized is 1.0 >= 0.7
  });

  it('4. Disconnected nodes: betweenness is 0 and no bottlenecks flagged', () => {
    const nodes = ['Isolated1', 'Isolated2', 'Isolated3'];
    const edges: DependencyEdge[] = [];

    const result = computeBetweennessCentrality(nodes, edges);
    assert.equal(result.get('Isolated1'), 0);
    assert.equal(result.get('Isolated2'), 0);
    assert.equal(result.get('Isolated3'), 0);

    const bottlenecks = identifyBottlenecks(nodes, edges, 0.3);
    assert.equal(bottlenecks.length, 0);
  });

  it('5. Ignores REFERENCES edges and only evaluates BLOCKS edges', () => {
    const nodes = ['A', 'B', 'C'];
    const edges: DependencyEdge[] = [
      { from: 'A', to: 'B', type: 'REFERENCES' },
      { from: 'B', to: 'C', type: 'REFERENCES' },
    ];

    const result = computeBrandesMetrics(nodes, edges);
    assert.equal(result.rawScores.get('B'), 0);
  });
});
