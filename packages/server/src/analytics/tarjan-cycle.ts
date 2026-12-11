import type { DependencyEdge, Anomaly } from '@gsd-viz/shared';

export interface DetectCyclesOptions {
  maxNodes?: number;
}

/**
 * Detects circular dependencies in a directed dependency graph using Tarjan's Strongly Connected Components (SCC) algorithm.
 * Filters edges to 'BLOCKS' type strictly (ignoring 'REFERENCES' to prevent false positive alerts).
 * Mitigates T-06-01 by bounding node count and iterative/controlled recursion.
 */
export function detectDependencyCycles(
  nodes: string[],
  edges: DependencyEdge[],
  options?: DetectCyclesOptions
): Anomaly[] {
  const maxNodes = options?.maxNodes ?? 5000;
  if (nodes.length > maxNodes) {
    throw new Error(`Graph exceeds maximum allowed node threshold of ${maxNodes} (mitigation T-06-01)`);
  }

  // Filter edges strictly to BLOCKS dependencies
  const blockingEdges = edges.filter((e) => e.type === 'BLOCKS');

  // Build adjacency list for unique nodes
  const adj = new Map<string, string[]>();
  const allNodesSet = new Set<string>();

  for (const node of nodes) {
    allNodesSet.add(node);
    if (!adj.has(node)) {
      adj.set(node, []);
    }
  }

  for (const edge of blockingEdges) {
    allNodesSet.add(edge.from);
    allNodesSet.add(edge.to);

    if (!adj.has(edge.from)) {
      adj.set(edge.from, []);
    }
    if (!adj.has(edge.to)) {
      adj.set(edge.to, []);
    }
    adj.get(edge.from)!.push(edge.to);
  }

  const allNodes = Array.from(allNodesSet);
  if (allNodes.length > maxNodes) {
    throw new Error(`Graph exceeds maximum allowed node threshold of ${maxNodes} (mitigation T-06-01)`);
  }

  // Tarjan's SCC state
  let index = 0;
  const indices = new Map<string, number>();
  const lowlinks = new Map<string, number>();
  const onStack = new Map<string, boolean>();
  const stack: string[] = [];
  const sccs: string[][] = [];

  function strongconnect(v: string) {
    indices.set(v, index);
    lowlinks.set(v, index);
    index++;
    stack.push(v);
    onStack.set(v, true);

    const neighbors = adj.get(v) || [];
    for (const w of neighbors) {
      if (!indices.has(w)) {
        strongconnect(w);
        lowlinks.set(v, Math.min(lowlinks.get(v)!, lowlinks.get(w)!));
      } else if (onStack.get(w)) {
        lowlinks.set(v, Math.min(lowlinks.get(v)!, indices.get(w)!));
      }
    }

    if (lowlinks.get(v) === indices.get(v)) {
      const scc: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        onStack.set(w, false);
        scc.push(w);
      } while (w !== v);
      sccs.push(scc);
    }
  }

  for (const node of allNodes) {
    if (!indices.has(node)) {
      strongconnect(node);
    }
  }

  const anomalies: Anomaly[] = [];

  for (const scc of sccs) {
    const sccSet = new Set(scc);

    // An SCC is a cycle if it has > 1 node OR a single node with a self-loop
    let isCycle = false;
    if (scc.length > 1) {
      isCycle = true;
    } else if (scc.length === 1) {
      const singleNode = scc[0];
      const neighbors = adj.get(singleNode) || [];
      if (neighbors.includes(singleNode)) {
        isCycle = true;
      }
    }

    if (!isCycle) {
      continue;
    }

    // Reconstruct cycle path sequence using BFS / DFS inside this SCC
    const cyclePath = reconstructCyclePath(scc, adj);

    const cycleId = `cycle-${[...scc].sort().join('-')}`;
    const timestamp = new Date().toISOString();

    anomalies.push({
      id: cycleId,
      type: 'circular_dependency',
      severity: 'critical',
      title: 'Circular Dependency Detected',
      description: `Circular blocking dependency detected: ${cyclePath.join(' -> ')}`,
      affectedNodes: [...scc].sort(),
      cyclePath,
      timestamp,
    });
  }

  return anomalies;
}

/**
 * Reconstructs a directed cycle path sequence within an SCC.
 * Returns an array like ['A', 'B', 'C', 'A'].
 */
function reconstructCyclePath(scc: string[], adj: Map<string, string[]>): string[] {
  const sccSet = new Set(scc);

  // If self-loop
  if (scc.length === 1) {
    return [scc[0], scc[0]];
  }

  const startNode = scc[0];
  const queue: Array<{ current: string; path: string[] }> = [{ current: startNode, path: [startNode] }];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const { current, path } = queue.shift()!;
    const neighbors = adj.get(current) || [];

    for (const neighbor of neighbors) {
      if (!sccSet.has(neighbor)) continue;

      if (neighbor === startNode && path.length > 1) {
        return [...path, neighbor];
      }

      if (!path.includes(neighbor)) {
        queue.push({ current: neighbor, path: [...path, neighbor] });
      }
    }
  }

  // Fallback: If no simple cycle returning to startNode found directly via BFS,
  // find any back-edge cycle in the SCC
  const simpleCycle = findAnyCycleInScc(scc, adj);
  if (simpleCycle.length > 0) {
    return simpleCycle;
  }

  return [...scc, scc[0]];
}

function findAnyCycleInScc(scc: string[], adj: Map<string, string[]>): string[] {
  const sccSet = new Set(scc);
  for (const startNode of scc) {
    const queue: Array<{ current: string; path: string[] }> = [{ current: startNode, path: [startNode] }];
    while (queue.length > 0) {
      const { current, path } = queue.shift()!;
      const neighbors = adj.get(current) || [];
      for (const neighbor of neighbors) {
        if (!sccSet.has(neighbor)) continue;
        if (neighbor === startNode && path.length > 1) {
          return [...path, neighbor];
        }
        if (!path.includes(neighbor) && path.length <= scc.length) {
          queue.push({ current: neighbor, path: [...path, neighbor] });
        }
      }
    }
  }
  return [];
}
