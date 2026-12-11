import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  useProjectStore,
  useActiveSnapshot,
  useIsTimeTraveling,
  useActiveCommitHash,
  clearClientSnapshotCache,
} from '../src/store/project-store.ts';
import type { ProjectSnapshot } from '@gsd-viz/shared';
import { KanbanBoard } from '../src/components/temporal/kanban/KanbanBoard.tsx';
import { TimelineView } from '../src/components/temporal/gantt/TimelineView.tsx';
import { ProjectTreeView } from '../src/components/views/tree/ProjectTreeView.tsx';
import { MasterLayout } from '../src/components/layout/MasterLayout.tsx';

describe('Universal Cross-View Temporal Projection (Phase 45 / TIME-04, D-02)', () => {
  const liveSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test',
    projectName: 'gsd-viz-live-project',
    lastUpdated: '2026-11-29T15:00:00Z',
    milestones: [
      {
        id: 'root',
        name: 'Active Milestone',
        status: 'in-progress',
        phases: [
          {
            number: 1,
            name: 'Phase 1 - Foundational Infrastructure',
            slug: '01-foundational-infrastructure',
            status: 'completed',
            requirements: ['REQ-01'],
            plans: [
              {
                id: '01-01',
                phase: '1',
                plan: 1,
                wave: 1,
                status: 'completed',
                depends_on: [],
                requirements: ['REQ-01'],
                files_modified: ['src/core.ts'],
                tasks: [{ id: '1', name: 'Task 1', type: 'auto', status: 'completed', files: [] }],
              },
              {
                id: '01-02',
                phase: '1',
                plan: 2,
                wave: 2,
                status: 'completed',
                depends_on: ['01-01'],
                requirements: ['REQ-01'],
                files_modified: ['src/api.ts'],
                tasks: [{ id: '1', name: 'Task 2', type: 'auto', status: 'completed', files: [] }],
              },
            ],
          },
          {
            number: 2,
            name: 'Phase 2 - Live Telemetry HUD',
            slug: '02-live-telemetry-hud',
            status: 'in-progress',
            requirements: ['REQ-02'],
            plans: [
              {
                id: '02-01',
                phase: '2',
                plan: 1,
                wave: 1,
                status: 'in-progress',
                depends_on: ['01-02'],
                requirements: ['REQ-02'],
                files_modified: ['src/hud.ts'],
                tasks: [{ id: '1', name: 'Task 1', type: 'auto', status: 'in-progress', files: [] }],
              },
            ],
          },
        ],
      },
    ],
    phases: [
      {
        number: 1,
        name: 'Phase 1 - Foundational Infrastructure',
        slug: '01-foundational-infrastructure',
        status: 'completed',
        requirements: ['REQ-01'],
        plans: [
          {
            id: '01-01',
            phase: '1',
            plan: 1,
            wave: 1,
            status: 'completed',
            depends_on: [],
            requirements: ['REQ-01'],
            files_modified: ['src/core.ts'],
            tasks: [{ id: '1', name: 'Task 1', type: 'auto', status: 'completed', files: [] }],
          },
          {
            id: '01-02',
            phase: '1',
            plan: 2,
            wave: 2,
            status: 'completed',
            depends_on: ['01-01'],
            requirements: ['REQ-01'],
            files_modified: ['src/api.ts'],
            tasks: [{ id: '1', name: 'Task 2', type: 'auto', status: 'completed', files: [] }],
          },
        ],
      },
      {
        number: 2,
        name: 'Phase 2 - Live Telemetry HUD',
        slug: '02-live-telemetry-hud',
        status: 'in-progress',
        requirements: ['REQ-02'],
        plans: [
          {
            id: '02-01',
            phase: '2',
            plan: 1,
            wave: 1,
            status: 'in-progress',
            depends_on: ['01-02'],
            requirements: ['REQ-02'],
            files_modified: ['src/hud.ts'],
            tasks: [{ id: '1', name: 'Task 1', type: 'auto', status: 'in-progress', files: [] }],
          },
        ],
      },
    ],
    requirements: [],
    state: {
      activePhase: '01-foundational-infrastructure',
      activePlan: '01-01',
      decisions: ['Use Zustand for client state'],
      blockers: [],
      metrics: {
        totalPhases: 2,
        completedPhases: 1,
        totalPlans: 3,
        completedPlans: 2,
        totalRequirements: 2,
        completedRequirements: 1,
        percentComplete: 66,
      },
    },
  };

  const historicalSnapshot: ProjectSnapshot = {
    workspaceRoot: '/test',
    projectName: 'gsd-viz-historical-rev1',
    lastUpdated: '2026-11-15T10:00:00Z',
    milestones: [
      {
        id: 'root',
        name: 'Active Milestone',
        status: 'in-progress',
        phases: [
          {
            number: 1,
            name: 'Phase 1 - Foundational Infrastructure',
            slug: '01-foundational-infrastructure',
            status: 'in-progress',
            requirements: ['REQ-01'],
            plans: [
              {
                id: '01-01',
                phase: '1',
                plan: 1,
                wave: 1,
                status: 'in-progress',
                depends_on: [],
                requirements: ['REQ-01'],
                files_modified: ['src/core.ts'],
                tasks: [{ id: '1', name: 'Task 1', type: 'auto', status: 'in-progress', files: [] }],
              },
            ],
          },
        ],
      },
    ],
    phases: [
      {
        number: 1,
        name: 'Phase 1 - Foundational Infrastructure',
        slug: '01-foundational-infrastructure',
        status: 'in-progress',
        requirements: ['REQ-01'],
        plans: [
          {
            id: '01-01',
            phase: '1',
            plan: 1,
            wave: 1,
            status: 'in-progress',
            depends_on: [],
            requirements: ['REQ-01'],
            files_modified: ['src/core.ts'],
            tasks: [{ id: '1', name: 'Task 1', type: 'auto', status: 'in-progress', files: [] }],
          },
        ],
      },
    ],
    requirements: [],
    state: {
      activePhase: '01-foundational-infrastructure',
      activePlan: '01-01',
      decisions: [],
      blockers: [],
      metrics: {
        totalPhases: 1,
        completedPhases: 0,
        totalPlans: 1,
        completedPlans: 0,
        totalRequirements: 1,
        completedRequirements: 0,
        percentComplete: 0,
      },
    },
  };

  beforeEach(() => {
    clearClientSnapshotCache();
    useProjectStore.getState().exitTimeTravel();
    useProjectStore.getState().setSnapshot(liveSnapshot);
  });

  afterEach(() => {
    useProjectStore.getState().exitTimeTravel();
  });

  test('useActiveSnapshot() transparently proxies between live and historical snapshots', () => {
    // 1. Live state: historicalSnapshot is null
    assert.equal(useIsTimeTraveling(), false);
    const live = useActiveSnapshot();
    assert.equal(live?.projectName, 'gsd-viz-live-project');
    assert.equal(live?.phases.length, 2);

    // 2. Time travel active: set historicalSnapshot & activeCommitHash
    useProjectStore.setState({
      activeCommitHash: 'hash-abc-1234',
      historicalSnapshot: historicalSnapshot,
    });

    assert.equal(useIsTimeTraveling(), true);
    assert.equal(useActiveCommitHash(), 'hash-abc-1234');
    const hist = useActiveSnapshot();
    assert.equal(hist?.projectName, 'gsd-viz-historical-rev1');
    assert.equal(hist?.phases.length, 1);
    assert.equal(hist?.phases[0].status, 'in-progress');

    // 3. Return to live: exitTimeTravel() resets to live project snapshot
    useProjectStore.getState().exitTimeTravel();
    assert.equal(useIsTimeTraveling(), false);
    assert.equal(useActiveCommitHash(), null);
    const restored = useActiveSnapshot();
    assert.equal(restored?.projectName, 'gsd-viz-live-project');
    assert.equal(restored?.phases.length, 2);
  });

  test('KanbanBoard projects historical snapshot data without component branching', () => {
    // Under live state: Phase 1 contains plans 01-01 and 01-02
    const liveHtml = renderToStaticMarkup(React.createElement(KanbanBoard));
    assert.ok(liveHtml.includes('01-01'), 'Must include Plan 01-01');
    assert.ok(liveHtml.includes('01-02'), 'Must include Plan 01-02 in live state');

    // Enter time travel with historical snapshot (Plan 01-02 did not exist yet)
    useProjectStore.setState({
      activeCommitHash: 'hash-abc-1234',
      historicalSnapshot: historicalSnapshot,
    });

    const historicalHtml = renderToStaticMarkup(React.createElement(KanbanBoard));
    assert.ok(historicalHtml.includes('01-01'), 'Must include Plan 01-01 in historical state');
    assert.equal(
      historicalHtml.includes('01-02'),
      false,
      'Historical snapshot must not contain Plan 01-02'
    );

    // Exit time travel restores live view
    useProjectStore.getState().exitTimeTravel();
    const restoredHtml = renderToStaticMarkup(React.createElement(KanbanBoard));
    assert.ok(restoredHtml.includes('01-01'), 'Restored state must include Plan 01-01');
    assert.ok(restoredHtml.includes('01-02'), 'Restored state must include Plan 01-02 again');
  });

  test('TimelineView projects historical snapshot phases and milestones', () => {
    const liveHtml = renderToStaticMarkup(React.createElement(TimelineView));
    assert.ok(liveHtml.includes('Phase 1 - Foundational Infrastructure'));
    assert.ok(liveHtml.includes('Phase 2 - Live Telemetry HUD'));

    // Project historical revision
    useProjectStore.setState({
      activeCommitHash: 'hash-abc-1234',
      historicalSnapshot: historicalSnapshot,
    });

    const historicalHtml = renderToStaticMarkup(React.createElement(TimelineView));
    assert.ok(historicalHtml.includes('Phase 1 - Foundational Infrastructure'));
    assert.equal(
      historicalHtml.includes('Phase 2 - Live Telemetry HUD'),
      false,
      'TimelineView must not render Phase 2 in historical snapshot'
    );

    // Return to live
    useProjectStore.getState().exitTimeTravel();
    const restoredHtml = renderToStaticMarkup(React.createElement(TimelineView));
    assert.ok(restoredHtml.includes('Phase 2 - Live Telemetry HUD'));
  });

  test('ProjectTreeView projects historical hierarchy without crashing', () => {
    const liveHtml = renderToStaticMarkup(React.createElement(ProjectTreeView));
    assert.ok(liveHtml.includes('Phase 1 - Foundational Infrastructure'));
    assert.ok(liveHtml.includes('Phase 2 - Live Telemetry HUD'));

    useProjectStore.setState({
      activeCommitHash: 'hash-abc-1234',
      historicalSnapshot: historicalSnapshot,
    });

    const historicalHtml = renderToStaticMarkup(React.createElement(ProjectTreeView));
    assert.ok(historicalHtml.includes('Phase 1 - Foundational Infrastructure'));
    assert.equal(
      historicalHtml.includes('Phase 2 - Live Telemetry HUD'),
      false,
      'ProjectTreeView must project historical phase hierarchy'
    );

    // Return to live
    useProjectStore.getState().exitTimeTravel();
    const restoredHtml = renderToStaticMarkup(React.createElement(ProjectTreeView));
    assert.ok(restoredHtml.includes('Phase 2 - Live Telemetry HUD'));
  });

  test('MasterLayout renders historical time-travel banner when time traveling and hides it on return', () => {
    // 1. Live state: no time travel banner
    const liveHtml = renderToStaticMarkup(React.createElement(MasterLayout));
    assert.equal(liveHtml.includes('TIME TRAVEL ACTIVE'), false);

    // 2. Active time travel: renders banner with shortHash and Return button
    useProjectStore.setState({
      activeCommitHash: 'd7a9b3c4e5f6',
      historicalSnapshot: historicalSnapshot,
    });

    const travelHtml = renderToStaticMarkup(React.createElement(MasterLayout));
    assert.ok(travelHtml.includes('TIME TRAVEL ACTIVE'), 'Must render TIME TRAVEL ACTIVE banner');
    assert.ok(travelHtml.includes('d7a9b3c'), 'Must render short commit hash');
    assert.ok(travelHtml.includes('Return to Live'), 'Must render Return to Live action button');

    // 3. Exit time travel: banner disappears
    useProjectStore.getState().exitTimeTravel();
    const restoredHtml = renderToStaticMarkup(React.createElement(MasterLayout));
    assert.equal(restoredHtml.includes('TIME TRAVEL ACTIVE'), false);
  });
});
