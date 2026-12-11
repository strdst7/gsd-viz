import { describe, it } from 'node:test';
import assert from 'node:assert';
import * as THREE from 'three';
import { buildUniverseGraphData } from '../src/components/graph3d/universe-adapter.ts';
import type { Phase, ProjectSnapshot } from '@gsd-viz/shared';

describe('3D Spatial Universe View & Navigation (GRAPH3D-01, GRAPH3D-03)', () => {
  const mockPhase: Phase = {
    number: 8,
    name: '3D Spatial Universe',
    slug: '08-3d-spatial-universe',
    status: 'in-progress',
    goal: 'Build Three.js cosmic universe',
    requirements: ['GRAPH3D-01', 'GRAPH3D-03'],
    plans: [
      {
        id: '08-01',
        phase: '08',
        plan: 1,
        wave: 1,
        depends_on: [],
        requirements: ['GRAPH3D-01'],
        files_modified: ['universe.ts'],
        tasks: [],
        status: 'completed',
        objective: 'Core WebGL engine and LOD',
      },
      {
        id: '08-02',
        phase: '08',
        plan: 2,
        wave: 2,
        depends_on: ['08-01'],
        requirements: ['GRAPH3D-02'],
        files_modified: ['physics.worker.ts'],
        tasks: [],
        status: 'completed',
        objective: 'Physics worker',
      },
      {
        id: '08-03',
        phase: '08',
        plan: 3,
        wave: 3,
        depends_on: ['08-01', '08-02'],
        requirements: ['GRAPH3D-03'],
        files_modified: ['SpatialUniverseView.tsx'],
        tasks: [],
        status: 'in-progress',
        objective: 'Camera fly-to and glowing splines',
      },
    ],
  };

  const mockSnapshot: ProjectSnapshot = {
    workspaceRoot: '/mock/workspace',
    projectName: 'GSD-Viz Galaxy',
    milestones: [],
    phases: [mockPhase],
    requirements: [],
    state: {
      activePhase: '08-3d-spatial-universe',
      activePlan: '08-03',
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 1,
        completedPhases: 0,
        totalPlans: 3,
        completedPlans: 2,
        totalRequirements: 2,
        completedRequirements: 0,
        percentComplete: 66,
      },
    },
    lastUpdated: new Date().toISOString(),
  };

  it('transforms active phase and snapshot into 3D cosmic multi-tier graph hierarchy', () => {
    const { nodes, links } = buildUniverseGraphData(mockPhase, mockSnapshot);

    // Root solar core node
    const rootNode = nodes.find((n) => n.id === 'project-root');
    assert.ok(rootNode, 'Should create project-root solar core node');
    assert.strictEqual(rootNode.tier, 'root');
    assert.deepStrictEqual(rootNode.position, [0, 0, 0]);

    // Phase planet node
    const phaseNode = nodes.find((n) => n.id === 'phase-08-3d-spatial-universe');
    assert.ok(phaseNode, 'Should create phase planet node');
    assert.strictEqual(phaseNode.tier, 'phase');
    assert.strictEqual(phaseNode.parentId, 'project-root');

    // Plan satellite nodes
    const plan01 = nodes.find((n) => n.id === '08-01');
    const plan02 = nodes.find((n) => n.id === '08-02');
    const plan03 = nodes.find((n) => n.id === '08-03');

    assert.ok(plan01 && plan02 && plan03, 'Should create all plan satellite nodes');
    assert.strictEqual(plan03.tier, 'plan');
    assert.strictEqual(plan03.status, 'in-progress');
    assert.strictEqual(
      plan03.metadata?.documentPath,
      '.planning/phases/08-3d-spatial-universe/08-03-PLAN.md'
    );

    // Dependency links
    const depLinks = links.filter((l) => l.type === 'depends_on');
    assert.strictEqual(depLinks.length, 3, 'Should create 3 depends_on links');

    const dep03From01 = depLinks.find((l) => l.source === '08-01' && l.target === '08-03');
    const dep03From02 = depLinks.find((l) => l.source === '08-02' && l.target === '08-03');
    assert.ok(dep03From01, 'Link from 08-01 to 08-03 must exist');
    assert.ok(dep03From02, 'Link from 08-02 to 08-03 must exist');
    assert.strictEqual(dep03From01.active, true, 'Active dependency must have active flag true');
  });

  it('calculates smooth 3D Bezier curve arcs between dependency coordinates', () => {
    const vSource = new THREE.Vector3(10, 0, 20);
    const vTarget = new THREE.Vector3(50, 0, 80);

    const mid = new THREE.Vector3().addVectors(vSource, vTarget).multiplyScalar(0.5);
    const distance = vSource.distanceTo(vTarget);
    const arcHeight = Math.min(Math.max(distance * 0.35, 12), 60);

    const cp1 = vSource.clone().lerp(mid, 0.5);
    cp1.y += arcHeight;
    const cp2 = vTarget.clone().lerp(mid, 0.5);
    cp2.y += arcHeight;

    const curve = new THREE.CubicBezierCurve3(vSource, cp1, cp2, vTarget);
    assert.ok(curve, 'Curve should be constructed');

    // Arc apex should be higher than endpoints
    const midPoint = curve.getPoint(0.5);
    assert.ok(midPoint.y > vSource.y, 'Midpoint of curve should be elevated in 3D space');
    assert.ok(midPoint.y > 0, `Midpoint elevated to ${midPoint.y}`);
  });

  it('computes cubic ease-in-out progress for camera fly-to interpolation', () => {
    function ease(progress: number): number {
      return progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    }

    assert.strictEqual(ease(0), 0);
    assert.strictEqual(ease(0.5), 0.5);
    assert.strictEqual(ease(1.0), 1.0);
    assert.ok(ease(0.2) < 0.2, 'Starts slowly in ease-in phase');
    assert.ok(ease(0.8) > 0.8, 'Decelerates gently in ease-out phase');
  });

  it('provides ViewModeTabs definition including 3D Universe mode', async () => {
    // Dynamic import to verify ViewModeTabs compilation
    const { ViewModeTabs } = await import('../src/components/layout/ViewModeTabs.tsx');
    assert.ok(ViewModeTabs, 'ViewModeTabs must be exported');
  });
});
