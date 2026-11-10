import type { ProjectSnapshot, Phase, Plan } from '@gsd-viz/shared';
import { SpatialNode3D, SpatialLink3D, SpatialGraphData3D } from './types';
import { getPlanDocumentPath } from '../../utils/plan-path.ts';

/**
 * Builds 3D cosmic nodes and links from the current Phase or whole ProjectSnapshot.
 * Central Sun (root) -> Phase Planets -> Plan Satellites -> Task asteroids.
 */
export function buildUniverseGraphData(
  activePhase?: Phase | null,
  snapshot?: ProjectSnapshot | null
): SpatialGraphData3D {
  const nodes: SpatialNode3D[] = [];
  const links: SpatialLink3D[] = [];

  // 1. Central Solar Core (Project Root)
  nodes.push({
    id: 'project-root',
    name: snapshot?.projectName || 'Project Universe Core',
    tier: 'root',
    position: [0, 0, 0],
    radius: 9,
    status: 'in-progress',
    metadata: {
      type: 'root',
    },
  });

  const phasesToProcess: Phase[] = [];
  if (activePhase) {
    phasesToProcess.push(activePhase);
  } else if (snapshot?.phases && snapshot.phases.length > 0) {
    phasesToProcess.push(...snapshot.phases);
  }

  const phaseCount = phasesToProcess.length;
  const phaseOrbitRadius = 80;

  phasesToProcess.forEach((phase, pIdx) => {
    const phaseAngle = (pIdx / Math.max(phaseCount, 1)) * Math.PI * 2;
    const px = Math.cos(phaseAngle) * phaseOrbitRadius;
    const pz = Math.sin(phaseAngle) * phaseOrbitRadius;
    const py = (pIdx % 2 === 0 ? 1 : -1) * 12;

    const phaseNodeId = `phase-${phase.slug || phase.number}`;
    nodes.push({
      id: phaseNodeId,
      name: phase.name || `Phase ${phase.number}`,
      tier: 'phase',
      position: [px, py, pz],
      radius: 6,
      status: phase.status,
      parentId: 'project-root',
      metadata: {
        phaseSlug: phase.slug,
        phaseNumber: phase.number,
        goal: phase.goal,
        requirements: phase.requirements,
        documentPath: `.planning/phases/${phase.slug || `phase-${phase.number}`}/${phase.slug || `phase-${phase.number}`}-CONTEXT.md`,
      },
    });

    // Sun -> Phase gravitational tether
    links.push({
      source: 'project-root',
      target: phaseNodeId,
      type: 'contains',
      strength: 0.8,
    });

    const plans = phase.plans || [];
    const planCount = plans.length;
    const planOrbitRadius = 35;

    // Fast lookup for dependency wiring
    const planMap = new Map<string, Plan>();
    for (const plan of plans) {
      planMap.set(plan.id, plan);
      planMap.set(String(plan.plan), plan);
      planMap.set(String(plan.plan).padStart(2, '0'), plan);
    }

    plans.forEach((plan, plIdx) => {
      const planAngle = (plIdx / Math.max(planCount, 1)) * Math.PI * 2;
      const waveOffset = ((plan.wave || 1) - 1) * 15;
      const lx = px + Math.cos(planAngle) * (planOrbitRadius + waveOffset);
      const lz = pz + Math.sin(planAngle) * (planOrbitRadius + waveOffset);
      const ly = py + ((plIdx % 3) - 1) * 10;

      const planDocPath = getPlanDocumentPath(phase.slug || `phase-${phase.number}`, plan.id);

      nodes.push({
        id: plan.id,
        name: plan.objective || `Plan ${plan.id}`,
        tier: 'plan',
        position: [lx, ly, lz],
        radius: 3.5,
        status: plan.status,
        parentId: phaseNodeId,
        metadata: {
          planId: plan.id,
          phaseSlug: phase.slug,
          wave: plan.wave,
          tasksCount: plan.tasks?.length || 0,
          completedTasksCount: plan.tasks?.filter((t) => t.status === 'completed').length || 0,
          documentPath: planDocPath,
          dependsOn: plan.depends_on,
        },
      });

      // Phase -> Plan orbital containment link
      links.push({
        source: phaseNodeId,
        target: plan.id,
        type: 'contains',
        strength: 0.5,
      });

      // Dependency links between plans
      if (plan.depends_on && plan.depends_on.length > 0) {
        for (const dep of plan.depends_on) {
          const parent = planMap.get(dep);
          const parentId = parent ? parent.id : dep;
          links.push({
            source: parentId,
            target: plan.id,
            type: 'depends_on',
            strength: 1.0,
            active: parent?.status === 'in-progress' || plan.status === 'in-progress',
          });
        }
      }
    });
  });

  return { nodes, links };
}
