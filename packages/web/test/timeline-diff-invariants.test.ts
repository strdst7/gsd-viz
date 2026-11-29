import { it, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { transformSnapshotToG6 } from '../src/components/graph/macro/g6-adapter.ts';
import type { ProjectSnapshot, TimelineDiffResult } from '@gsd-viz/shared';

describe('AntV G6 Macro DAG Visual Diffing & AST Theme Invariants (TIME-05, D-02, D-03)', () => {
  const rootDir = path.resolve(import.meta.dirname, '..');

  const mockSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test',
    projectName: 'gsd-viz',
    lastUpdated: '2026-11-29T12:00:00Z',
    milestones: [],
    phases: [
      {
        number: 1,
        name: 'Core System',
        slug: '01-core',
        status: 'completed',
        requirements: [],
        plans: [
          {
            id: '01-01',
            phase: '01',
            plan: 1,
            wave: 1,
            depends_on: [],
            requirements: [],
            files_modified: [],
            tasks: [{ id: 't1', name: 'Task 1', files: [], type: 'auto', status: 'completed' }],
            status: 'completed',
            objective: 'Build core foundation',
          },
          {
            id: '01-02',
            phase: '01',
            plan: 2,
            wave: 2,
            depends_on: ['01-01'],
            requirements: [],
            files_modified: [],
            tasks: [{ id: 't2', name: 'Task 2', files: [], type: 'auto', status: 'in-progress' }],
            status: 'in-progress',
            objective: 'Extend core pipeline',
          },
        ],
      },
      {
        number: 2,
        name: 'Visual Diff',
        slug: '02-diff',
        status: 'in-progress',
        requirements: [],
        plans: [
          {
            id: '02-01',
            phase: '02',
            plan: 1,
            wave: 1,
            depends_on: [],
            requirements: [],
            files_modified: [],
            tasks: [],
            status: 'planned',
            objective: 'New visual diff module',
          },
        ],
      },
    ],
    requirements: [],
    state: {
      activePhase: '02-diff',
      activePlan: null,
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 2,
        completedPhases: 1,
        totalPlans: 3,
        completedPlans: 1,
        totalRequirements: 0,
        completedRequirements: 0,
        percentComplete: 33,
      },
    },
  };

  const mockDiff: TimelineDiffResult = {
    fromCommit: 'base123',
    toCommit: 'head456',
    fromStateType: 'COMMITTED_HISTORICAL',
    toStateType: 'DIRTY_WORKING_TREE',
    phases: [
      {
        phaseNumber: 1,
        phaseName: 'Core System',
        status: 'modified',
        plans: [
          {
            planId: '01-01',
            phaseNumber: 1,
            status: 'unchanged',
            tasksAdded: 0,
            tasksCompleted: 1,
          },
          {
            planId: '01-02',
            phaseNumber: 1,
            status: 'modified',
            tasksAdded: 2,
            tasksCompleted: 1,
            details: 'Added 2 tasks',
          },
          {
            planId: '01-03',
            phaseNumber: 1,
            status: 'removed',
            tasksAdded: 0,
            tasksCompleted: 0,
            details: 'Legacy plan decommissioned',
          },
        ],
      },
      {
        phaseNumber: 2,
        phaseName: 'Visual Diff',
        status: 'added',
        plans: [
          {
            planId: '02-01',
            phaseNumber: 2,
            status: 'added',
            tasksAdded: 1,
            tasksCompleted: 0,
          },
        ],
      },
      {
        phaseNumber: 3,
        phaseName: 'Experimental',
        status: 'removed',
        plans: [
          {
            planId: '03-01',
            phaseNumber: 3,
            status: 'removed',
            tasksAdded: 0,
            tasksCompleted: 0,
            details: 'Decommissioned experimental plan',
          },
        ],
      },
    ],
    requirements: [],
    summary: {
      changedPlanCount: 3,
      addedTaskCount: 3,
      completedTaskCount: 2,
      requirementTransitionsCount: 0,
      phasesAdded: 1,
      phasesModified: 1,
      phasesRemoved: 1,
    },
    timestamp: '2026-11-29T12:00:00Z',
  };

  // 1. G6 Macro DAG Visual Diff Decoration Tests
  describe('transformSnapshotToG6 visual diff styling', () => {
    it('decorates added nodes with emerald border, lineWidth 3, and +ADDED badgeText', () => {
      const g6Data = transformSnapshotToG6(mockSnapshot, undefined, mockDiff);
      const addedNode = g6Data.nodes.find((n) => n.id === '02-01');

      assert.ok(addedNode, 'Plan 02-01 must exist in G6 node output');
      assert.equal(addedNode.style?.stroke, '#10b981', 'Added node must have emerald stroke');
      assert.equal(addedNode.style?.lineWidth, 3, 'Added node must have lineWidth 3');
      assert.equal(addedNode.style?.badgeText, '+ADDED', 'Added node must have badgeText +ADDED');
      assert.equal(addedNode.data.diffStatus, 'added');
    });

    it('decorates modified nodes with amber border, lineWidth 3, lineDash, and ~MODIFIED badgeText', () => {
      const g6Data = transformSnapshotToG6(mockSnapshot, undefined, mockDiff);
      const modNode = g6Data.nodes.find((n) => n.id === '01-02');

      assert.ok(modNode, 'Plan 01-02 must exist in G6 node output');
      assert.equal(modNode.style?.stroke, '#f59e0b', 'Modified node must have amber stroke');
      assert.equal(modNode.style?.lineWidth, 3, 'Modified node must have lineWidth 3');
      assert.deepEqual(modNode.style?.lineDash, [6, 3], 'Modified node must have dashed scanline style');
      assert.equal(modNode.style?.badgeText, '~MODIFIED', 'Modified node must have badgeText ~MODIFIED');
      assert.equal(modNode.data.diffStatus, 'modified');
    });

    it('decorates unchanged nodes with default status color without diff badges', () => {
      const g6Data = transformSnapshotToG6(mockSnapshot, undefined, mockDiff);
      const unchangedNode = g6Data.nodes.find((n) => n.id === '01-01');

      assert.ok(unchangedNode, 'Plan 01-01 must exist in G6 node output');
      assert.equal(unchangedNode.style?.badgeText, undefined, 'Unchanged node must not have badgeText');
      assert.equal(unchangedNode.style?.stroke, '#10b981', 'Completed node has default status stroke');
      assert.equal(unchangedNode.style?.lineWidth, 2, 'Default lineWidth is 2');
    });

    it('injects ghost nodes for removed plans and preserves macro topology stability', () => {
      // Snapshot has 3 plans: 01-01, 01-02, 02-01
      // Diff contains 2 removed plans not in snapshot: 01-03, 03-01
      const g6Data = transformSnapshotToG6(mockSnapshot, undefined, mockDiff);

      assert.equal(g6Data.nodes.length, 5, 'Total nodes must include the 2 removed ghost plans (3 + 2 = 5)');

      const ghost0103 = g6Data.nodes.find((n) => n.id === '01-03');
      assert.ok(ghost0103, 'Must inject ghost node for removed plan 01-03');
      assert.equal(ghost0103.style?.stroke, '#f43f5e', 'Removed ghost node must have rose stroke');
      assert.deepEqual(ghost0103.style?.lineDash, [4, 4], 'Removed ghost node must have dashed wireframe border');
      assert.equal(ghost0103.style?.opacity, 0.45, 'Removed ghost node must have 45% opacity');
      assert.equal(ghost0103.style?.badgeText, '-REMOVED');
      assert.equal(ghost0103.data.isGhost, true);

      const ghost0301 = g6Data.nodes.find((n) => n.id === '03-01');
      assert.ok(ghost0301, 'Must inject ghost node for removed plan 03-01');
      assert.equal(ghost0301.style?.stroke, '#f43f5e');
      assert.equal(ghost0301.style?.opacity, 0.45);

      // Check ghost combo for removed phase 3
      const ghostCombo = g6Data.combos?.find((c) => c.id === 'combo-phase-3');
      assert.ok(ghostCombo, 'Must inject ghost combo for removed phase 3');
      assert.equal(ghostCombo.style?.stroke, '#f43f5e');
      assert.deepEqual(ghostCombo.style?.lineDash, [4, 4]);
      assert.equal(ghostCombo.style?.opacity, 0.45);
    });
  });

  // 2. Automated AST Scanner & Theme Invariant Check
  describe('AST scanner theme morphology invariants (REQ-THEME-04)', () => {
    const filesToAudit = [
      'src/components/graph/diff/DiffDecoratorLayer.tsx',
      'src/components/graph/diff/diff-types.ts',
      'src/components/graph/PlanCardNode.tsx',
      'src/components/graph/GraphCanvas.tsx',
      'src/components/graph/macro/g6-adapter.ts',
      'src/components/graph/macro/MacroGraphCanvas.tsx',
    ];

    it('guarantees zero hardcoded rounded utility classes across all diff and graph components', () => {
      // Forbidden classes: rounded, rounded-sm, rounded-md, rounded-lg, rounded-xl, rounded-2xl, rounded-3xl
      // Permitted: rounded-none, rounded-full (for circular LEDs or status pings)
      const forbiddenRadiusPattern = /\brounded-(sm|md|lg|xl|2xl|3xl)\b|\brounded(?!\-full|\-none)\b/g;

      for (const relPath of filesToAudit) {
        const fullPath = path.join(rootDir, relPath);
        if (!fs.existsSync(fullPath)) continue;

        const content = fs.readFileSync(fullPath, 'utf8');
        const stripped = content.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
        const matches = stripped.match(forbiddenRadiusPattern) || [];

        assert.equal(
          matches.length,
          0,
          `File ${relPath} contains forbidden hardcoded Tailwind radius classes: [${matches.join(
            ', '
          )}]. All corners must bind to var(--theme-corner-radius) or morphological primitives.`
        );
      }
    });

    it('ensures DiffDecoratorLayer and PlanCardNode bind to --theme-corner-radius', () => {
      const diffDecoratorPath = path.join(rootDir, 'src/components/graph/diff/DiffDecoratorLayer.tsx');
      const planCardPath = path.join(rootDir, 'src/components/graph/PlanCardNode.tsx');

      const diffContent = fs.readFileSync(diffDecoratorPath, 'utf8');
      const planContent = fs.readFileSync(planCardPath, 'utf8');

      assert.ok(
        diffContent.includes('--theme-corner-radius'),
        'DiffDecoratorLayer must bind to var(--theme-corner-radius)'
      );
      assert.ok(
        planContent.includes('--theme-corner-radius'),
        'PlanCardNode must bind to var(--theme-corner-radius)'
      );
      assert.ok(
        planContent.includes('--theme-clip-cut'),
        'PlanCardNode must bind to var(--theme-clip-cut)'
      );
    });
  });
});
