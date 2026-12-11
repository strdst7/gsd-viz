import type { Plan } from '@gsd-viz/shared';

export interface CPMNode {
  id: string;
  plan: Plan;
  duration: number;
  es: number; // Early Start
  ef: number; // Early Finish
  ls: number; // Late Start
  lf: number; // Late Finish
  slack: number; // Total Float: LS - ES (or LF - EF)
  isCritical: boolean;
  dependencies: string[]; // Predecessors (IDs this node depends on)
  dependents: string[]; // Successors (IDs that depend on this node)
}

export interface CPMScheduleResult {
  nodes: Map<string, CPMNode>;
  criticalPath: string[]; // IDs of critical path nodes
  projectDuration: number;
  hasCycle?: boolean;
}

/**
 * Normalizes dependency references so that if a dependency is specified as
 * '01-01' or '1' or '01' it matches corresponding plan IDs.
 */
function resolveDependencyId(dep: string, planIds: Set<string>): string | null {
  if (planIds.has(dep)) return dep;

  const cleanDep = dep.replace(/-PLAN$/i, '');

  for (const id of planIds) {
    const cleanId = id.replace(/-PLAN$/i, '');
    if (
      id === dep ||
      cleanId === cleanDep ||
      cleanId.endsWith(`-${cleanDep}`) ||
      id.endsWith(`-${dep}`) ||
      cleanId.endsWith(cleanDep)
    ) {
      return id;
    }
  }
  return null;
}

/**
 * Checks for cycles using Tarjan's or simple DFS cycle detection.
 * Returns true if a cycle is detected.
 */
function hasCycleInGraph(
  planIds: string[],
  adj: Map<string, string[]>
): boolean {
  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  function dfs(node: string): boolean {
    visited.add(node);
    recursionStack.add(node);

    const neighbors = adj.get(node) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        if (dfs(neighbor)) return true;
      } else if (recursionStack.has(neighbor)) {
        return true;
      }
    }

    recursionStack.delete(node);
    return false;
  }

  for (const id of planIds) {
    if (!visited.has(id)) {
      if (dfs(id)) return true;
    }
  }
  return false;
}

/**
 * Topological sort of plans. Returns empty array or throws if cyclic.
 */
function topologicalSort(
  planIds: string[],
  dependencies: Map<string, string[]>
): string[] {
  const inDegree = new Map<string, number>();
  const outgoing = new Map<string, string[]>();

  for (const id of planIds) {
    inDegree.set(id, 0);
    outgoing.set(id, []);
  }

  for (const [id, deps] of dependencies.entries()) {
    for (const dep of deps) {
      // dep -> id
      outgoing.get(dep)?.push(id);
      inDegree.set(id, (inDegree.get(id) || 0) + 1);
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const result: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    result.push(current);

    const nextNodes = outgoing.get(current) || [];
    for (const next of nextNodes) {
      const nextDeg = (inDegree.get(next) || 0) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) {
        queue.push(next);
      }
    }
  }

  return result;
}

/**
 * Calculates PERT/CPM schedule for a set of plans.
 * Fulfills D-02, VIEW-02, and T-03-03 (mitigating infinite loops on cycle).
 */
export function calculateCPMSchedule(plans: Plan[]): CPMScheduleResult {
  const nodes = new Map<string, CPMNode>();
  if (!plans || plans.length === 0) {
    return {
      nodes,
      criticalPath: [],
      projectDuration: 0,
      hasCycle: false,
    };
  }

  const planMap = new Map<string, Plan>();
  const planIds = new Set<string>();

  for (const p of plans) {
    planMap.set(p.id, p);
    planIds.add(p.id);
  }

  // Build resolved dependency lists
  const dependenciesMap = new Map<string, string[]>(); // node -> predecessors
  const dependentsMap = new Map<string, string[]>(); // node -> successors

  for (const p of plans) {
    dependenciesMap.set(p.id, []);
    dependentsMap.set(p.id, []);
  }

  for (const p of plans) {
    const resolvedDeps: string[] = [];
    for (const dep of p.depends_on || []) {
      const resolved = resolveDependencyId(dep, planIds);
      if (resolved && resolved !== p.id) {
        resolvedDeps.push(resolved);
      }
    }
    dependenciesMap.set(p.id, resolvedDeps);
  }

  for (const [id, deps] of dependenciesMap.entries()) {
    for (const dep of deps) {
      dependentsMap.get(dep)?.push(id);
    }
  }

  // T-03-03: Cycle Detection & Graceful Fallback
  // If cycle is detected, fallback to wave-based start/finish calculation
  const isCyclic = hasCycleInGraph(Array.from(planIds), dependentsMap);

  if (isCyclic) {
    // Fallback: Use wave index to approximate linear schedule
    let maxEf = 0;
    for (const p of plans) {
      const duration = Math.max(1, p.tasks?.length || 1);
      const wave = Math.max(1, p.wave || 1);
      const es = (wave - 1) * 2;
      const ef = es + duration;
      maxEf = Math.max(maxEf, ef);

      nodes.set(p.id, {
        id: p.id,
        plan: p,
        duration,
        es,
        ef,
        ls: es,
        lf: ef,
        slack: 0,
        isCritical: true,
        dependencies: dependenciesMap.get(p.id) || [],
        dependents: dependentsMap.get(p.id) || [],
      });
    }

    return {
      nodes,
      criticalPath: Array.from(planIds),
      projectDuration: maxEf,
      hasCycle: true,
    };
  }

  // Standard PERT/CPM Forward and Backward Passes
  const topoOrder = topologicalSort(Array.from(planIds), dependenciesMap);

  // Initialize node structs
  for (const p of plans) {
    // Duration estimation: derive from plan task count (min 1)
    const duration = Math.max(1, p.tasks?.length || 1);
    nodes.set(p.id, {
      id: p.id,
      plan: p,
      duration,
      es: 0,
      ef: duration,
      ls: 0,
      lf: duration,
      slack: 0,
      isCritical: false,
      dependencies: dependenciesMap.get(p.id) || [],
      dependents: dependentsMap.get(p.id) || [],
    });
  }

  // 1. Forward Pass (ES and EF)
  for (const id of topoOrder) {
    const node = nodes.get(id)!;
    let maxPredecessorEf = 0;

    for (const predId of node.dependencies) {
      const predNode = nodes.get(predId);
      if (predNode) {
        maxPredecessorEf = Math.max(maxPredecessorEf, predNode.ef);
      }
    }

    node.es = maxPredecessorEf;
    node.ef = node.es + node.duration;
  }

  // Calculate project duration
  let projectDuration = 0;
  for (const node of nodes.values()) {
    projectDuration = Math.max(projectDuration, node.ef);
  }

  // 2. Backward Pass (LF and LS)
  // Traverse in reverse topological order
  const reverseTopo = [...topoOrder].reverse();

  for (const id of reverseTopo) {
    const node = nodes.get(id)!;

    if (node.dependents.length === 0) {
      // Terminal node: LF = projectDuration
      node.lf = projectDuration;
    } else {
      let minSuccessorLs = Infinity;
      for (const succId of node.dependents) {
        const succNode = nodes.get(succId);
        if (succNode) {
          minSuccessorLs = Math.min(minSuccessorLs, succNode.ls);
        }
      }
      node.lf = minSuccessorLs === Infinity ? projectDuration : minSuccessorLs;
    }

    node.ls = node.lf - node.duration;

    // 3. Slack / Total Float
    node.slack = Math.max(0, node.ls - node.es);

    // 4. Critical Path (slack === 0 within float tolerance)
    node.isCritical = Math.abs(node.slack) < 0.001;
  }

  const criticalPath = Array.from(nodes.values())
    .filter((n) => n.isCritical)
    .sort((a, b) => a.es - b.es)
    .map((n) => n.id);

  return {
    nodes,
    criticalPath,
    projectDuration,
    hasCycle: false,
  };
}
