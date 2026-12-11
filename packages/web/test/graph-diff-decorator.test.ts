import { it, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  useProjectStore,
  getClientDiffCache,
  clearClientDiffCache,
} from '../src/store/project-store.ts';
import {
  getPlanDiffStatus,
  getPhaseDiffStatus,
  getPlanDiffDelta,
  getPhaseDiffDelta,
} from '../src/components/graph/diff/diff-types.ts';
import {
  DiffDecoratorLayer,
  DiffBadge,
  getDiffHaloStyle,
} from '../src/components/graph/diff/DiffDecoratorLayer.tsx';
import { buildGraphNodesAndEdges } from '../src/components/graph/graph-utils.ts';
import { PlanCardNode } from '../src/components/graph/PlanCardNode.tsx';
import { ReactFlowProvider } from '@xyflow/react';
import type { TimelineDiffResult, Phase } from '@gsd-viz/shared';

describe('DiffDecoratorLayer, Diff Fetching & Layout Stability (Phase 45 / TIME-04, TIME-05, D-02)', () => {
  const originalFetch = globalThis.fetch;

  const mockDiff: TimelineDiffResult = {
    fromCommit: 'abc1234',
    toCommit: 'working-tree',
    fromStateType: 'COMMITTED_HISTORICAL',
    toStateType: 'DIRTY_WORKING_TREE',
    phases: [
      {
        phaseNumber: 1,
        phaseName: 'Foundation',
        status: 'modified',
        plans: [
          {
            planId: '01-01',
            phaseNumber: 1,
            status: 'unchanged',
            tasksAdded: 0,
            tasksCompleted: 2,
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
            details: 'Deprecated plan removed',
          },
        ],
      },
      {
        phaseNumber: 2,
        phaseName: 'Timeline Engine',
        status: 'added',
        plans: [
          {
            planId: '02-01',
            phaseNumber: 2,
            status: 'added',
            tasksAdded: 3,
            tasksCompleted: 0,
          },
        ],
      },
      {
        phaseNumber: 3,
        phaseName: 'Old Experiments',
        status: 'removed',
        plans: [],
      },
    ],
    requirements: [],
    summary: {
      changedPlanCount: 3,
      addedTaskCount: 5,
      completedTaskCount: 3,
      requirementTransitionsCount: 0,
      phasesAdded: 1,
      phasesModified: 1,
      phasesRemoved: 1,
    },
    timestamp: '2026-11-29T12:00:00Z',
  };

  beforeEach(() => {
    clearClientDiffCache();
    useProjectStore.setState({
      activeDiff: null,
      activeCommitHash: null,
      historicalSnapshot: null,
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearClientDiffCache();
  });

  // 1. Diff Status Classification Tests
  describe('diff-types status categorization', () => {
    it('correctly categorizes plan diff statuses', () => {
      assert.equal(getPlanDiffStatus('01-01', mockDiff), 'unchanged');
      assert.equal(getPlanDiffStatus('01-02', mockDiff), 'modified');
      assert.equal(getPlanDiffStatus('01-03', mockDiff), 'removed');
      assert.equal(getPlanDiffStatus('02-01', mockDiff), 'added');
      assert.equal(getPlanDiffStatus('non-existent', mockDiff), 'unchanged');
      assert.equal(getPlanDiffStatus('01-01', null), 'unchanged');
    });

    it('matches plan IDs regardless of casing or -PLAN suffix', () => {
      assert.equal(getPlanDiffStatus('01-02-PLAN', mockDiff), 'modified');
      assert.equal(getPlanDiffStatus('01-03-plan', mockDiff), 'removed');
      assert.equal(getPlanDiffStatus('02-01-PLAN', mockDiff), 'added');
    });

    it('correctly categorizes phase diff statuses', () => {
      assert.equal(getPhaseDiffStatus(1, mockDiff), 'modified');
      assert.equal(getPhaseDiffStatus('1', mockDiff), 'modified');
      assert.equal(getPhaseDiffStatus('01', mockDiff), 'modified');
      assert.equal(getPhaseDiffStatus(2, mockDiff), 'added');
      assert.equal(getPhaseDiffStatus('02', mockDiff), 'added');
      assert.equal(getPhaseDiffStatus(3, mockDiff), 'removed');
      assert.equal(getPhaseDiffStatus(99, mockDiff), 'unchanged');
      assert.equal(getPhaseDiffStatus(1, null), 'unchanged');
    });

    it('retrieves detailed plan and phase diff deltas', () => {
      const planDelta = getPlanDiffDelta('01-02', mockDiff);
      assert.ok(planDelta);
      assert.equal(planDelta.tasksAdded, 2);
      assert.equal(planDelta.status, 'modified');

      const phaseDelta = getPhaseDiffDelta(2, mockDiff);
      assert.ok(phaseDelta);
      assert.equal(phaseDelta.phaseName, 'Timeline Engine');
      assert.equal(phaseDelta.status, 'added');
    });
  });

  // 2. Diff Fetching & LRU Caching Tests
  describe('project-store diff fetching & LRU caching', () => {
    it('queries GET /api/timeline/diff and caches the result', async () => {
      let requestedUrl = '';
      globalThis.fetch = (async (url: string | URL) => {
        requestedUrl = String(url);
        return {
          ok: true,
          status: 200,
          json: async () => mockDiff,
        } as Response;
      }) as any;

      const diff = await useProjectStore.getState().fetchTimelineDiff('abc1234');
      assert.ok(diff);
      assert.equal(diff.fromCommit, 'abc1234');
      assert.ok(requestedUrl.includes('/api/timeline/diff?from=abc1234'));

      // Check LRU cache populated
      const cache = getClientDiffCache();
      assert.equal(cache.has('abc1234->working-tree'), true);

      // Second call should return cached object without invoking fetch
      let secondFetchCalled = false;
      globalThis.fetch = (async () => {
        secondFetchCalled = true;
        return { ok: false } as Response;
      }) as any;

      const cachedDiff = await useProjectStore.getState().fetchTimelineDiff('abc1234');
      assert.equal(cachedDiff, diff);
      assert.equal(secondFetchCalled, false);
    });

    it('scrubToCommit triggers fetchTimelineDiff and updates activeDiff in store', async () => {
      globalThis.fetch = (async (url: string | URL) => {
        const urlStr = String(url);
        if (urlStr.includes('/api/timeline/snapshot/')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              commit: { hash: 'abc1234', stateType: 'COMMITTED_HISTORICAL' },
              snapshot: { phases: [], requirements: [] },
              cached: true,
            }),
          } as Response;
        }
        if (urlStr.includes('/api/timeline/diff')) {
          return {
            ok: true,
            status: 200,
            json: async () => mockDiff,
          } as Response;
        }
        return { ok: false, status: 404 } as Response;
      }) as any;

      await useProjectStore.getState().scrubToCommit('abc1234');

      const state = useProjectStore.getState();
      assert.equal(state.activeCommitHash, 'abc1234');
      assert.ok(state.activeDiff);
      assert.equal(state.activeDiff.fromCommit, 'abc1234');
    });

    it('exitTimeTravel and scrubToCommit(null) reset activeDiff to null', async () => {
      useProjectStore.setState({ activeDiff: mockDiff, activeCommitHash: 'abc1234' });

      useProjectStore.getState().exitTimeTravel();
      assert.equal(useProjectStore.getState().activeDiff, null);

      useProjectStore.setState({ activeDiff: mockDiff, activeCommitHash: 'abc1234' });
      await useProjectStore.getState().scrubToCommit(null);
      assert.equal(useProjectStore.getState().activeDiff, null);
    });
  });

  // 3. Dagre Ghost Node Layout Stability Tests
  describe('graph-utils layout stability with ghost nodes', () => {
    it('synthesizes ghost plans for removed plans, preventing coordinate collapse', () => {
      const livePhase: Phase = {
        number: 1,
        name: 'Foundation',
        slug: '01-foundation',
        status: 'in-progress',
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
            tasks: [],
            status: 'completed',
          },
          {
            id: '01-02',
            phase: '01',
            plan: 2,
            wave: 2,
            depends_on: ['01-01'],
            requirements: [],
            files_modified: [],
            tasks: [],
            status: 'in-progress',
          },
        ],
      };

      // Without diff: should produce 2 nodes
      const elementsWithoutDiff = buildGraphNodesAndEdges(livePhase);
      assert.equal(elementsWithoutDiff.nodes.length, 2);

      // With diff containing removed plan '01-03': should inject ghost plan '01-03'
      const elementsWithDiff = buildGraphNodesAndEdges(livePhase, undefined, mockDiff);
      assert.equal(elementsWithDiff.nodes.length, 3);

      const ghostNode = elementsWithDiff.nodes.find((n) => n.id === '01-03');
      assert.ok(ghostNode, 'Must include ghost node for removed plan 01-03');
      assert.equal(ghostNode.data.plan.id, '01-03');
      assert.ok(ghostNode.position.x !== undefined);
      assert.ok(ghostNode.position.y !== undefined);
    });
  });

  // 4. DiffDecoratorLayer Visual Presentation Tests
  describe('DiffDecoratorLayer and DiffBadge markup & styles', () => {
    it('renders DiffBadge with appropriate status labels and theme border radius', () => {
      const addedHtml = renderToStaticMarkup(
        React.createElement(DiffBadge, { status: 'added' })
      );
      assert.ok(addedHtml.includes('+ADDED'));
      assert.ok(addedHtml.includes('border-emerald-500'));
      assert.ok(addedHtml.includes('var(--theme-corner-radius'));

      const modifiedHtml = renderToStaticMarkup(
        React.createElement(DiffBadge, {
          status: 'modified',
          delta: {
            planId: '01-02',
            phaseNumber: 1,
            status: 'modified',
            tasksAdded: 3,
            tasksCompleted: 0,
          },
        })
      );
      assert.ok(modifiedHtml.includes('+3 tasks'));
      assert.ok(modifiedHtml.includes('border-amber-500'));
      assert.ok(modifiedHtml.includes('var(--theme-corner-radius'));

      const removedHtml = renderToStaticMarkup(
        React.createElement(DiffBadge, { status: 'removed' })
      );
      assert.ok(removedHtml.includes('-REMOVED'));
      assert.ok(removedHtml.includes('border-rose-500'));
      assert.ok(removedHtml.includes('border-dashed'));

      const unchangedHtml = renderToStaticMarkup(
        React.createElement(DiffBadge, { status: 'unchanged' })
      );
      assert.equal(unchangedHtml, '');
    });

    it('renders DiffDecoratorLayer with halo styles and zero hardcoded rounded classes', () => {
      const html = renderToStaticMarkup(
        React.createElement(
          DiffDecoratorLayer,
          { status: 'added' },
          React.createElement('div', null, 'Plan Card Content')
        )
      );

      assert.ok(html.includes('Plan Card Content'));
      assert.ok(html.includes('+ADDED'));
      assert.ok(html.includes('box-shadow:0 0 14px rgba(16, 185, 129, 0.5)'));
      assert.ok(html.includes('var(--theme-corner-radius'));

      // Check halo styles function
      const addedHalo = getDiffHaloStyle('added');
      assert.equal(addedHalo.borderColor, 'rgba(16, 185, 129, 0.85)');

      const modHalo = getDiffHaloStyle('modified');
      assert.equal(modHalo.borderColor, 'rgba(245, 158, 11, 0.85)');

      const remHalo = getDiffHaloStyle('removed');
      assert.equal(remHalo.borderStyle, 'dashed');
      assert.equal(remHalo.opacity, 0.45);
    });
  });

  // 5. PlanCardNode Visual Diff Halos & Theme Invariant Tests
  describe('PlanCardNode visual diff halos & morphology invariants (TIME-05, D-02)', () => {
    const samplePlan = {
      id: '01-02',
      phase: '01',
      plan: 2,
      wave: 1,
      depends_on: [],
      requirements: ['REQ-01'],
      files_modified: ['src/index.ts'],
      tasks: [
        {
          id: 't-1',
          name: 'Task 1',
          type: 'auto' as const,
          files: ['src/index.ts'],
          status: 'completed' as const,
        },
      ],
      status: 'in-progress' as const,
      objective: 'Core plan objective',
    };

    it('renders neon green glowing halo for added plans', () => {
      useProjectStore.setState({ activeDiff: mockDiff });

      const addedPlan = { ...samplePlan, id: '02-01', phase: '02' };
      const html = renderToStaticMarkup(
        React.createElement(
          ReactFlowProvider,
          null,
          React.createElement(PlanCardNode, {
            id: 'node-02-01',
            type: 'planNode',
            data: { plan: addedPlan },
          } as any)
        )
      );

      assert.ok(html.includes('+ADDED'), 'Must display +ADDED badge');
      assert.ok(html.includes('border-emerald-500'), 'Must apply emerald border class');
      assert.ok(html.includes('0 0 14px rgba(16, 185, 129, 0.5)'), 'Must apply neon halo box-shadow');
      assert.ok(html.includes('var(--theme-corner-radius'), 'Must bind to --theme-corner-radius');
    });

    it('renders amber scanline halo and task delta for modified plans', () => {
      useProjectStore.setState({ activeDiff: mockDiff });

      const modifiedPlan = { ...samplePlan, id: '01-02', phase: '01' };
      const html = renderToStaticMarkup(
        React.createElement(
          ReactFlowProvider,
          null,
          React.createElement(PlanCardNode, {
            id: 'node-01-02',
            type: 'planNode',
            data: { plan: modifiedPlan },
          } as any)
        )
      );

      assert.ok(html.includes('+2 tasks'), 'Must display task delta badge (+2 tasks)');
      assert.ok(html.includes('border-amber-500'), 'Must apply amber border class');
      assert.ok(html.includes('0 0 14px rgba(245, 158, 11, 0.5)'), 'Must apply amber halo box-shadow');
    });

    it('renders ghost wireframe silhouette for removed plans', () => {
      useProjectStore.setState({ activeDiff: mockDiff });

      const removedPlan = { ...samplePlan, id: '01-03', phase: '01' };
      const html = renderToStaticMarkup(
        React.createElement(
          ReactFlowProvider,
          null,
          React.createElement(PlanCardNode, {
            id: 'node-01-03',
            type: 'planNode',
            data: { plan: removedPlan },
          } as any)
        )
      );

      assert.ok(html.includes('-REMOVED'), 'Must display -REMOVED badge');
      assert.ok(html.includes('border-dashed'), 'Must have dashed border for wireframe silhouette');
      assert.ok(html.includes('opacity-45') || html.includes('opacity:0.45'), 'Must render with reduced opacity');
      assert.ok(html.includes('grayscale'), 'Must render with desaturated background/filter');
    });

    it('verifies PlanCardNode has zero hardcoded Tailwind radius classes and binds --theme-corner-radius', () => {
      const filePath = path.resolve(import.meta.dirname, '../src/components/graph/PlanCardNode.tsx');
      const content = fs.readFileSync(filePath, 'utf8');

      const forbiddenRadiusPattern = /\brounded-(sm|md|lg|xl|2xl|3xl)\b|\brounded(?!\-full|\-none)\b/g;
      const stripped = content.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
      const matches = stripped.match(forbiddenRadiusPattern) || [];

      assert.equal(
        matches.length,
        0,
        `PlanCardNode contains forbidden radius classes: [${matches.join(', ')}]`
      );
      assert.ok(content.includes('--theme-corner-radius'), 'Must bind to --theme-corner-radius');
      assert.ok(content.includes('--theme-clip-cut'), 'Must bind to --theme-clip-cut');
    });
  });
});
