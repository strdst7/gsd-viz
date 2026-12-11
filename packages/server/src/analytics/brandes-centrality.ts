import type { DependencyEdge, Anomaly, BottleneckMetric } from '@gsd-viz/shared';

export interface CentralityResult {
  rawScores: Map<string, number>;
  normalizedScores: Map<string, number>;
  metrics: BottleneckMetric[];
}

/**
 * Brandes' algorithm for betweenness centrality on directed acyclic or general unweighted graphs.
 * Time complexity: O(V * E).
 *
 * For each source node s in V:
 *   1. BFS traversal to compute shortest path distances and number of shortest paths sigma[v].
 *   2. Reverse topological / distance accumulation of dependency delta[v].
 *
 * Note on edge direction:
 * An edge `{ from: A, to: B, type: 'BLOCKS' }` means A blocks B (A -> B).
 * Work/progress flows from A to B. Betweenness centrality measures how often a node falls
 * on the shortest directed paths between pairs of nodes.
 */
export function computeBetweennessCentrality(
  nodes: string[],
  edges: DependencyEdge[]
): Map<string, number> {
  const result = computeBrandesMetrics(nodes, edges);
  return result.normalizedScores;
}

/**
 * Full Brandes metrics computation returning raw scores, normalized scores, and BottleneckMetric objects.
 */
export function computeBrandesMetrics(
  nodes: string[],
  edges: DependencyEdge[]
): CentralityResult {
  const uniqueNodes = Array.from(new Set(nodes));
  const adj = new Map<string, string[]>();
  const reverseAdj = new Map<string, string[]>();

  for (const v of uniqueNodes) {
    adj.set(v, []);
    reverseAdj.set(v, []);
  }

  // Only consider BLOCKS edges for dependency path bottleneck analysis
  for (const edge of edges) {
    if (edge.type === 'BLOCKS') {
      if (adj.has(edge.from) && adj.has(edge.to)) {
        adj.get(edge.from)!.push(edge.to);
        reverseAdj.get(edge.to)!.push(edge.from);
      }
    }
  }

  const C_B = new Map<string, number>();
  for (const v of uniqueNodes) {
    C_B.set(v, 0);
  }

  // Brandes algorithm BFS passes
  for (const s of uniqueNodes) {
    const S: string[] = [];
    const P = new Map<string, string[]>();
    const sigma = new Map<string, number>();
    const d = new Map<string, number>();
    const delta = new Map<string, number>();

    for (const w of uniqueNodes) {
      P.set(w, []);
      sigma.set(w, 0);
      d.set(w, -1);
      delta.set(w, 0);
    }

    sigma.set(s, 1);
    d.set(s, 0);

    const Q: string[] = [s];

    while (Q.length > 0) {
      const v = Q.shift()!;
      S.push(v);

      const neighbors = adj.get(v) || [];
      for (const w of neighbors) {
        // Path discovery
        if (d.get(w)! < 0) {
          d.set(w, d.get(v)! + 1);
          Q.push(w);
        }
        // Path counting
        if (d.get(w)! === d.get(v)! + 1) {
          sigma.set(w, sigma.get(w)! + sigma.get(v)!);
          P.get(w)!.push(v);
        }
      }
    }

    // Accumulation: back-propagation of dependencies
    while (S.length > 0) {
      const w = S.pop()!;
      const predecessors = P.get(w) || [];
      for (const v of predecessors) {
        const coeff = (sigma.get(v)! / sigma.get(w)!) * (1 + delta.get(w)!);
        delta.set(v, delta.get(v)! + coeff);
      }
      if (w !== s) {
        C_B.set(w, C_B.get(w)! + delta.get(w)!);
      }
    }
  }

  // Calculate normalization
  const n = uniqueNodes.length;
  // For directed graphs, the theoretical maximum betweenness is (n - 1) * (n - 2)
  const theoreticalMax = n > 2 ? (n - 1) * (n - 2) : 1;

  let maxObserved = 0;
  for (const score of C_B.values()) {
    if (score > maxObserved) {
      maxObserved = score;
    }
  }

  const normalized = new Map<string, number>();
  const metrics: BottleneckMetric[] = [];

  for (const v of uniqueNodes) {
    const rawScore = C_B.get(v) || 0;
    // Normalize to [0, 1] relative to theoretical max or relative to max observed score if small graph
    const normScore = maxObserved > 0 ? Number((rawScore / maxObserved).toFixed(4)) : 0;
    normalized.set(v, normScore);

    // Compute downstream dependent count (reachable descendants via BFS)
    const dependentCount = countDescendants(v, adj);

    metrics.push({
      nodeId: v,
      score: Number(rawScore.toFixed(4)),
      normalizedScore: normScore,
      dependentCount,
    });
  }

  // Sort metrics descending by score
  metrics.sort((a, b) => b.score - a.score);

  return {
    rawScores: C_B,
    normalizedScores: normalized,
    metrics,
  };
}

/**
 * Counts the number of downstream dependent nodes reachable from a node.
 */
function countDescendants(startNode: string, adj: Map<string, string[]>): number {
  const visited = new Set<string>();
  const queue = [startNode];
  visited.add(startNode);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const neighbors = adj.get(curr) || [];
    for (const next of neighbors) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  return visited.size - 1; // Exclude startNode itself
}

/**
 * Identifies bottleneck nodes in the graph based on normalized betweenness centrality threshold.
 * Generates Anomaly alerts of type 'bottleneck' for nodes exceeding threshold.
 */
export function identifyBottlenecks(
  nodes: string[],
  edges: DependencyEdge[],
  threshold = 0.3
): Anomaly[] {
  const { metrics } = computeBrandesMetrics(nodes, edges);
  const anomalies: Anomaly[] = [];

  for (const metric of metrics) {
    // Only flag nodes that have dependencies passing through them and exceed the threshold
    if (metric.normalizedScore >= threshold && metric.score > 0) {
      anomalies.push({
        id: `bottleneck-${metric.nodeId}`,
        type: 'bottleneck',
        severity: metric.normalizedScore >= 0.7 ? 'critical' : 'warning',
        title: `Structural Execution Bottleneck: ${metric.nodeId}`,
        description: `Plan '${metric.nodeId}' is on the critical execution path with betweenness score ${metric.score} (normalized: ${metric.normalizedScore}). Delays here will paralyze ${metric.dependentCount} downstream dependent plans.`,
        affectedNodes: [metric.nodeId],
        timestamp: new Date().toISOString(),
      });
    }
  }

  return anomalies;
}
