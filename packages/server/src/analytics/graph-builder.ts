import type { ProjectSnapshot, DependencyEdge, Anomaly } from '@gsd-viz/shared';
import { detectDependencyCycles } from './tarjan-cycle.js';
import { auditOrphansAndIntegrity } from './orphan-audit.js';

export interface GraphData {
  nodes: string[];
  edges: DependencyEdge[];
}

/**
 * Builds a directed dependency graph of nodes and typed BLOCKS / REFERENCES edges from a ProjectSnapshot.
 * - Extracts plan IDs as graph nodes.
 * - Translates plan.depends_on into directed '{ from: depId, to: plan.id, type: "BLOCKS" }' edges.
 * - Identifies cross-phase or informational references into '{ from, to, type: "REFERENCES" }' edges.
 */
export function buildGraphFromSnapshot(snapshot: ProjectSnapshot): GraphData {
  const nodesSet = new Set<string>();
  const edges: DependencyEdge[] = [];

  // Register all plan nodes
  for (const phase of snapshot.phases || []) {
    for (const plan of phase.plans || []) {
      const planId = plan.id ? plan.id.trim() : String(plan.plan || '');
      if (planId) {
        nodesSet.add(planId);
      }
    }
  }

  // Build edges
  for (const phase of snapshot.phases || []) {
    for (const plan of phase.plans || []) {
      const toId = plan.id ? plan.id.trim() : String(plan.plan || '');
      if (!toId) continue;

      // Blocking dependencies: depends_on
      if (Array.isArray(plan.depends_on)) {
        for (const dep of plan.depends_on) {
          const fromId = dep.trim();
          if (fromId) {
            edges.push({
              from: fromId,
              to: toId,
              type: 'BLOCKS',
            });
            // Also ensure node is tracked even if external/missing
            nodesSet.add(fromId);
          }
        }
      }

      // Check objective or tasks for informational cross-references to other plans
      // e.g. references to "@01-01" or "01-01"
      if (plan.objective) {
        extractReferences(plan.objective, toId, nodesSet, edges);
      }
      for (const task of plan.tasks || []) {
        if (task.action) extractReferences(task.action, toId, nodesSet, edges);
        if (task.verify) extractReferences(task.verify, toId, nodesSet, edges);
      }
    }
  }

  return {
    nodes: Array.from(nodesSet),
    edges,
  };
}

/**
 * Runs combined structural audits over a ProjectSnapshot:
 * 1. Cycle detection on BLOCKS edges using Tarjan's SCC.
 * 2. Orphan and integrity audit (unmapped requirements, broken references).
 */
export function runStructuralAudits(snapshot: ProjectSnapshot): Anomaly[] {
  const { nodes, edges } = buildGraphFromSnapshot(snapshot);
  const cycleAnomalies = detectDependencyCycles(nodes, edges);
  const orphanAnomalies = auditOrphansAndIntegrity(snapshot);

  return [...cycleAnomalies, ...orphanAnomalies];
}

function extractReferences(
  text: string,
  currentPlanId: string,
  knownNodes: Set<string>,
  edges: DependencyEdge[]
) {
  // Match patterns like @01-02 or references like "see 01-02"
  const refRegex = /@?(\d{2}-\d{2}(?:-[A-Za-z0-9_-]+)?)/g;
  let match: RegExpExecArray | null;
  while ((match = refRegex.exec(text)) !== null) {
    const targetRef = match[1];
    if (targetRef !== currentPlanId && knownNodes.has(targetRef)) {
      // Check if already present as BLOCKS edge
      const hasBlocking = edges.some(
        (e) => e.from === targetRef && e.to === currentPlanId && e.type === 'BLOCKS'
      );
      if (!hasBlocking) {
        // Avoid duplicate reference edges
        const hasRef = edges.some(
          (e) => e.from === currentPlanId && e.to === targetRef && e.type === 'REFERENCES'
        );
        if (!hasRef) {
          edges.push({
            from: currentPlanId,
            to: targetRef,
            type: 'REFERENCES',
          });
        }
      }
    }
  }
}
