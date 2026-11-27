import type { ProjectSnapshot, Phase, Plan, Status } from '@gsd-viz/shared';
import { getPlanDocumentPath } from '../../../utils/plan-path.ts';

export interface G6NodeData {
  id: string;
  data: {
    label: string;
    nodeType: 'plan' | 'phase-group' | 'milestone-group';
    planId?: string;
    phaseSlug?: string;
    wave?: number;
    title?: string;
    status?: Status;
    documentPath?: string;
    tasksCount?: number;
    completedTasksCount?: number;
    requirements?: string[];
    [key: string]: unknown;
  };
  style?: {
    labelText?: string;
    fill?: string;
    stroke?: string;
    lineWidth?: number;
    radius?: number;
    size?: number | [number, number];
    labelFill?: string;
    labelFontSize?: number;
    labelFontWeight?: 'bold' | 'normal' | 'bolder' | 'lighter' | number;
    badgeText?: string;
    [key: string]: unknown;
  };
  combo?: string;
  [key: string]: unknown;
}

export interface G6EdgeData {
  id: string;
  source: string;
  target: string;
  data?: {
    dependencyType?: 'plan' | 'phase';
    wave?: number;
    [key: string]: unknown;
  };
  style?: {
    stroke?: string;
    lineWidth?: number;
    endArrow?: boolean;
    labelText?: string;
    labelFill?: string;
    labelFontSize?: number;
    lineDash?: number[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface G6ComboData {
  id: string;
  data: {
    label: string;
    phaseNumber?: string | number;
    phaseSlug?: string;
    status?: Status;
    [key: string]: unknown;
  };
  style?: {
    labelText?: string;
    fill?: string;
    stroke?: string;
    lineWidth?: number;
    radius?: number;
    labelFill?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface MacroGraphData {
  nodes: G6NodeData[];
  edges: G6EdgeData[];
  combos?: G6ComboData[];
}

export const STATUS_COLORS: Record<Status, { fill: string; stroke: string; text: string; glow: string }> = {
  completed: {
    fill: '#064e3b', // emerald-900
    stroke: '#10b981', // emerald-500
    text: '#a7f3d0', // emerald-200
    glow: '#059669',
  },
  'in-progress': {
    fill: '#164e63', // cyan-900
    stroke: '#06b6d4', // cyan-500
    text: '#a5f3fc', // cyan-200
    glow: '#0891b2',
  },
  blocked: {
    fill: '#881337', // rose-900
    stroke: '#f43f5e', // rose-500
    text: '#fecdd3', // rose-200
    glow: '#e11d48',
  },
  planned: {
    fill: '#1e293b', // slate-800
    stroke: '#64748b', // slate-500
    text: '#cbd5e1', // slate-300
    glow: '#475569',
  },
  pending: {
    fill: '#0f172a', // slate-900
    stroke: '#475569', // slate-600
    text: '#94a3b8', // slate-400
    glow: '#334155',
  },
};

/**
 * Sanitizes markdown document paths and ensures they resolve relative to the workspace root.
 * Mitigation for T-04-06.
 */
export function sanitizeDocumentPath(path: string | undefined): string | null {
  if (!path || typeof path !== 'string') return null;
  const clean = path.trim().replace(/\\/g, '/');
  // Disallow directory traversal
  if (clean.includes('../') || clean.includes('..\\') || clean.startsWith('/')) {
    return null;
  }
  return clean;
}

/**
 * Transforms a complete ProjectSnapshot into G6 v5 compatible nodes and edges.
 */
export function transformSnapshotToG6(
  snapshot: ProjectSnapshot | null,
  simulatedStatuses?: Record<string, Status>
): MacroGraphData {
  if (!snapshot) {
    return { nodes: [], edges: [], combos: [] };
  }

  const nodes: G6NodeData[] = [];
  const edges: G6EdgeData[] = [];
  const combos: G6ComboData[] = [];

  const phases = snapshot.phases || [];
  const allPlanIds = new Set<string>();

  // Collect all plans to build global node registry and check dependency targets
  for (const phase of phases) {
    const phaseSlug = phase.slug || `phase-${phase.number}`;
    const comboId = `combo-${phaseSlug}`;

    combos.push({
      id: comboId,
      data: {
        label: `Phase ${phase.number}: ${phase.name}`,
        phaseNumber: phase.number,
        phaseSlug,
        status: phase.status,
      },
      style: {
        labelText: `Phase ${phase.number}: ${phase.name}`,
        fill: 'var(--bg-surface)',
        stroke: 'var(--border-subtle)',
        lineWidth: 1,
        radius: 8,
        labelFill: 'var(--text-muted)',
      },
    });

    const plans = phase.plans || [];
    for (const plan of plans) {
      allPlanIds.add(plan.id);

      const status: Status =
        simulatedStatuses && simulatedStatuses[plan.id]
          ? simulatedStatuses[plan.id]
          : plan.status || 'planned';

      const color = STATUS_COLORS[status] || STATUS_COLORS.planned;
      const tasks = plan.tasks || [];
      const completedTasks = tasks.filter((t) => t.status === 'completed').length;
      const docPath = sanitizeDocumentPath(
        getPlanDocumentPath(phaseSlug, plan.id)
      );

      nodes.push({
        id: plan.id,
        combo: comboId,
        data: {
          label: `${plan.id} (W${plan.wave || 1})`,
          nodeType: 'plan',
          planId: plan.id,
          phaseSlug,
          wave: plan.wave || 1,
          title: plan.objective || `${plan.id} Plan`,
          status,
          documentPath: docPath || undefined,
          tasksCount: tasks.length,
          completedTasksCount: completedTasks,
          requirements: plan.requirements || [],
        },
        style: {
          labelText: `${plan.id} [W${plan.wave || 1}]\n${(plan.objective || '').slice(0, 26)}${(plan.objective?.length || 0) > 26 ? '...' : ''}\n${completedTasks}/${tasks.length} tasks • ${status.toUpperCase()}`,
          fill: color.fill,
          stroke: color.stroke,
          lineWidth: 2,
          radius: 8,
          size: [210, 68],
          labelFill: '#f8fafc',
          labelFontSize: 11,
          labelFontWeight: 500,
        },
      });
    }
  }

  // Generate directed edges for plan dependencies
  const createdEdgeSet = new Set<string>();

  for (const phase of phases) {
    const plans = phase.plans || [];
    for (const plan of plans) {
      const dependencies = plan.depends_on || [];
      for (const depId of dependencies) {
        // If dependent plan exists in snapshot, create edge
        if (allPlanIds.has(depId)) {
          const edgeId = `edge-${depId}->${plan.id}`;
          if (!createdEdgeSet.has(edgeId)) {
            createdEdgeSet.add(edgeId);
            edges.push({
              id: edgeId,
              source: depId,
              target: plan.id,
              data: {
                dependencyType: 'plan',
                wave: plan.wave,
              },
              style: {
                stroke: 'var(--border-subtle)',
                lineWidth: 1.5,
                endArrow: true,
                labelText: plan.wave ? `W${plan.wave}` : undefined,
                labelFill: 'var(--text-muted)',
                labelFontSize: 9,
              },
            });
          }
        }
      }
    }
  }

  // REQ-MDAG-01: Implicit Topological Edge Synthesis
  // When explicit plan dependencies are sparse or zero, synthesize wave and phase corridors
  // so the macro DAG forms a cohesive directed flow rather than disconnected dislocated nodes.
  for (let i = 0; i < phases.length; i++) {
    const currentPhase = phases[i];
    const currentPlans = currentPhase.plans || [];

    // 1. Synthesize internal wave corridors within phase (W1 -> W2 -> W3...)
    const waveBuckets = new Map<number, Plan[]>();
    for (const p of currentPlans) {
      const w = p.wave || 1;
      if (!waveBuckets.has(w)) waveBuckets.set(w, []);
      waveBuckets.get(w)!.push(p);
    }

    const sortedWaves = Array.from(waveBuckets.keys()).sort((a, b) => a - b);
    for (let wIdx = 0; wIdx < sortedWaves.length - 1; wIdx++) {
      const fromWavePlans = waveBuckets.get(sortedWaves[wIdx]) || [];
      const toWavePlans = waveBuckets.get(sortedWaves[wIdx + 1]) || [];

      for (const toPlan of toWavePlans) {
        // Only synthesize if toPlan has no explicit dependencies
        const hasExplicitDep = (toPlan.depends_on || []).some((dep) => allPlanIds.has(dep));
        if (!hasExplicitDep && fromWavePlans.length > 0) {
          const fromPlan = fromWavePlans[0];
          const edgeId = `synth-wave-${fromPlan.id}->${toPlan.id}`;
          if (!createdEdgeSet.has(edgeId)) {
            createdEdgeSet.add(edgeId);
            edges.push({
              id: edgeId,
              source: fromPlan.id,
              target: toPlan.id,
              data: { dependencyType: 'plan', wave: toPlan.wave },
              style: {
                stroke: 'var(--border-subtle)',
                lineWidth: 1.5,
                lineDash: [4, 4],
                endArrow: true,
                labelText: `W${toPlan.wave || 2}`,
                labelFill: 'var(--text-muted)',
                labelFontSize: 9,
              },
            });
          }
        }
      }
    }

    // 2. Synthesize sequential phase bridge (Phase N terminal plans -> Phase N+1 initial plans)
    if (i < phases.length - 1) {
      const nextPhase = phases[i + 1];
      const nextPlans = nextPhase.plans || [];

      if (currentPlans.length > 0 && nextPlans.length > 0) {
        // Check if next phase already has incoming cross-phase edges
        const nextPhasePlanIds = new Set(nextPlans.map((p) => p.id));
        const hasIncomingCrossPhaseEdge = edges.some(
          (e) => !nextPhasePlanIds.has(e.source) && nextPhasePlanIds.has(e.target)
        );

        if (!hasIncomingCrossPhaseEdge) {
          // Connect terminal plan of current phase to first plan of next phase
          const sourcePlan = currentPlans[currentPlans.length - 1];
          const targetPlan = nextPlans[0];
          const edgeId = `synth-phase-${sourcePlan.id}->${targetPlan.id}`;

          if (!createdEdgeSet.has(edgeId)) {
            createdEdgeSet.add(edgeId);
            edges.push({
              id: edgeId,
              source: sourcePlan.id,
              target: targetPlan.id,
              data: { dependencyType: 'phase' },
              style: {
                stroke: 'var(--accent-primary)',
                lineWidth: 2,
                endArrow: true,
                labelText: `P${nextPhase.number}`,
                labelFill: 'var(--accent-primary)',
                labelFontSize: 10,
              },
            });
          }
        }
      }
    }
  }

  return { nodes, edges, combos };
}

/**
 * Generates a synthetic project snapshot with >250 nodes and dense edges
 * for high-density macro performance benchmarking.
 */
export function generateMockMacroProject(nodeCount: number = 300): ProjectSnapshot {
  const phasesCount = Math.max(5, Math.ceil(nodeCount / 20));
  const plansPerPhase = Math.ceil(nodeCount / phasesCount);

  const phases: Phase[] = [];
  let generatedPlans = 0;

  for (let p = 1; p <= phasesCount; p++) {
    const phaseSlug = `0${p}-phase-${p}`;
    const plans: Plan[] = [];

    const numPlans = Math.min(plansPerPhase, nodeCount - generatedPlans);
    for (let pl = 1; pl <= numPlans; pl++) {
      const planNumber = String(pl).padStart(2, '0');
      const planId = `${String(p).padStart(2, '0')}-${planNumber}`;
      const wave = (pl % 4) + 1;

      // Dependencies on previous plans in same phase or prior phase
      const depends_on: string[] = [];
      if (pl > 1 && wave > 1) {
        const priorPl = String(pl - 1).padStart(2, '0');
        depends_on.push(`${String(p).padStart(2, '0')}-${priorPl}`);
      }
      if (pl === 1 && p > 1) {
        // Depend on last plan of prior phase
        const priorPhaseLastPlan = `${String(p - 1).padStart(2, '0')}-01`;
        depends_on.push(priorPhaseLastPlan);
      }

      const statuses: Status[] = ['completed', 'in-progress', 'planned', 'pending'];
      const status = p < phasesCount / 2 ? 'completed' : statuses[(p + pl) % statuses.length];

      plans.push({
        id: planId,
        phase: phaseSlug,
        plan: pl,
        wave,
        depends_on,
        requirements: [`REQ-${planId}`],
        files_modified: [`src/feature-${planId}.ts`],
        tasks: [
          { name: `Task 1 for ${planId}`, type: 'auto', status: 'completed', files: [] },
          { name: `Task 2 for ${planId}`, type: 'auto', status: 'pending', files: [] },
        ],
        status,
        objective: `Synthetic macro plan node ${planId}`,
      });

      generatedPlans++;
      if (generatedPlans >= nodeCount) break;
    }

    phases.push({
      number: p,
      name: `Synthetic Scale Phase ${p}`,
      slug: phaseSlug,
      status: p === 1 ? 'completed' : 'in-progress',
      requirements: [`REQ-PHASE-${p}`],
      plans,
    });

    if (generatedPlans >= nodeCount) break;
  }

  return {
    workspaceRoot: '/mock/workspace',
    projectName: 'High-Density G6 Macro Benchmark',
    milestones: [
      {
        id: 'v1.0',
        name: 'Milestone 1.0',
        phases,
        status: 'in-progress',
      },
    ],
    phases,
    requirements: [],
    state: {
      activePhase: phases[0]?.slug || null,
      activePlan: phases[0]?.plans[0]?.id || null,
      decisions: ['Use AntV G6 v5 WebGL/Canvas renderer for >250 nodes'],
      blockers: [],
      metrics: {
        totalPhases: phases.length,
        completedPhases: 1,
        totalPlans: generatedPlans,
        completedPlans: Math.floor(generatedPlans / 2),
        totalRequirements: 10,
        completedRequirements: 5,
        percentComplete: 50,
      },
    },
    lastUpdated: new Date().toISOString(),
  };
}
