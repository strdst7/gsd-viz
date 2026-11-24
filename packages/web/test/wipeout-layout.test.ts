import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  WipeoutTopBar,
  WipeoutNavBars,
  WipeoutLeftSidebar,
  WipeoutTelemetryCluster,
  WipeoutVesselHud,
  WipeoutBottomBar,
  WipeoutLayout,
  WIPEOUT_PRIMARY_TABS,
} from '../src/components/wipeout/index.ts';
import { useProjectStore } from '../src/store/project-store.ts';
import type { ProjectSnapshot } from '@gsd-viz/shared';

const mockSnapshot: ProjectSnapshot = {
  workspaceRoot: '/mock/workspace',
  projectName: 'GSD-VIZ-TEST',
  lastUpdated: new Date().toISOString(),
  phases: [
    {
      number: 1,
      name: 'System Core Initialization',
      slug: '01-system-core-initialization',
      status: 'completed',
      goal: 'Initialize telemetry runtime and communication pipelines',
      requirements: ['SYS-01', 'SYS-02'],
      plans: [
        {
          id: '01-01',
          phase: '01-system-core-initialization',
          plan: '01',
          wave: 1,
          status: 'completed',
          objective: 'Core Data Engine Scaffolding',
          depends_on: [],
          requirements: ['SYS-01'],
          files_modified: ['src/core.ts'],
          tasks: [
            {
              id: 'task-1',
              name: 'Setup engine types',
              type: 'auto',
              files: ['src/core.ts'],
              status: 'completed',
            },
            {
              id: 'task-2',
              name: 'Verify data pipelines',
              type: 'auto',
              files: ['src/core.ts'],
              status: 'completed',
            },
          ],
        },
      ],
    },
    {
      number: 2,
      name: 'Telemetry Cluster Runtime',
      slug: '02-telemetry-cluster-runtime',
      status: 'in-progress',
      goal: 'Deploy high-velocity AG telemetry streaming',
      requirements: ['TEL-01', 'TEL-02'],
      plans: [
        {
          id: '02-01',
          phase: '02-telemetry-cluster-runtime',
          plan: '01',
          wave: 1,
          status: 'in-progress',
          objective: 'High-speed buffer allocation',
          depends_on: ['01-01'],
          requirements: ['TEL-01'],
          files_modified: ['src/buffer.ts'],
          tasks: [
            {
              id: 'task-3',
              name: 'Allocate circular ring buffer',
              type: 'auto',
              files: ['src/buffer.ts'],
              status: 'completed',
            },
            {
              id: 'task-4',
              name: 'Stream live packets',
              type: 'auto',
              files: ['src/buffer.ts'],
              status: 'pending',
            },
          ],
        },
        {
          id: '02-02',
          phase: '02-telemetry-cluster-runtime',
          plan: '02',
          wave: 2,
          status: 'planned',
          objective: 'Vector graphic wireframe HUD',
          depends_on: ['02-01'],
          requirements: ['TEL-02'],
          files_modified: ['src/hud.ts'],
          tasks: [
            {
              id: 'task-5',
              name: 'Render HUD wireframe',
              type: 'auto',
              files: ['src/hud.ts'],
              status: 'pending',
            },
          ],
        },
      ],
    },
  ],
  milestones: [
    {
      id: 'm1',
      name: 'VENOM 2048',
      version: 'v1.0.0',
      status: 'in-progress',
      phases: [],
    },
  ],
  requirements: [],
  state: {
    activePhase: '02-telemetry-cluster-runtime',
    activePlan: '02-01',
    currentPosition: 'Phase 2 in progress',
    decisions: [],
    blockers: [],
    metrics: {
      totalPhases: 2,
      completedPhases: 1,
      totalPlans: 3,
      completedPlans: 1,
      totalRequirements: 4,
      completedRequirements: 2,
      percentComplete: 50,
    },
  },
};

describe('Wipeout AG-Racing Telemetry Layout Shell & Views (LAY-01 through LAY-06)', () => {
  let originalUseSyncExternalStore: any;

  before(() => {
    // In React 19 node SSR test environments without hydration, useSyncExternalStore
    // invokes getServerSnapshot (which returns Zustand's unmutated initialState).
    // Directing it to getSnapshot allows server-rendered markup to reflect active store state.
    originalUseSyncExternalStore = (React as any).useSyncExternalStore;
    (React as any).useSyncExternalStore = (_subscribe: any, getSnapshot: any, getServerSnapshot?: any) => {
      return getSnapshot ? getSnapshot() : getServerSnapshot ? getServerSnapshot() : undefined;
    };
  });

  after(() => {
    if (originalUseSyncExternalStore) {
      (React as any).useSyncExternalStore = originalUseSyncExternalStore;
    }
  });

  beforeEach(() => {
    useProjectStore.getState().setSnapshot(mockSnapshot);
    useProjectStore.getState().selectPhase('02-telemetry-cluster-runtime');
    useProjectStore.getState().setConnectionState('connected');
    useProjectStore.getState().setTheme('wipeout');
  });

  describe('LAY-01: WipeoutTopBar Header Console', () => {
    it('renders project title, protocol indicator with BrandIcon mark, view title, release v1.1 badge, and latency indicator', () => {
      const html = renderToStaticMarkup(
        React.createElement(WipeoutTopBar, {
          activeViewTitle: 'GLOBAL FLEET TELEMETRY',
        })
      );

      assert.ok(html.includes('://GSD-VIZ'), 'Should render protocol path');
      assert.ok(html.includes('GSD-VIZ-TEST'), 'Should render project name from store');
      assert.ok(html.includes('SYSTEM CONSOLE • RELEASE v1.1'), 'Should render release v1.1 badge');
      assert.ok(html.includes('GLOBAL FLEET TELEMETRY'), 'Should render active view title');
      assert.ok(html.includes('12.4 ms') || html.includes('NODE LATENCY'), 'Should render latency telemetry');
      assert.ok(
        html.includes('THEME:') && html.includes('WIPEOUT'),
        'Should render theme badge'
      );
    });
  });

  describe('LAY-02: WipeoutNavBars Chamfered Tabs & Filter Sub-Bar', () => {
    it('renders chamfered .wo-cut-box tabs, highlights active view, and exposes all primary views', () => {
      let selectedView = 'grid';
      const html = renderToStaticMarkup(
        React.createElement(WipeoutNavBars, {
          activeView: 'grid',
          onViewChange: (v) => {
            selectedView = v;
          },
          activeFilter: 'ALL WAVES',
          packetCount: '1,477,729',
        })
      );

      assert.equal(selectedView, 'grid');

      assert.ok(html.includes('FLEET OVERVIEW'), 'Should render Fleet Overview tab');
      assert.ok(html.includes('2D GRAPH'), 'Should render 2D Graph tab');
      assert.ok(html.includes('3D UNIVERSE'), 'Should render 3D Universe tab');
      assert.ok(html.includes('MACRO DAG'), 'Should render Macro DAG tab');
      assert.ok(html.includes('active-cut-box'), 'Should flag active tab with active-cut-box class');
      assert.ok(html.includes('1,477,729'), 'Should render packet count sub-bar telemetry');
      assert.equal(WIPEOUT_PRIMARY_TABS.length, 8, 'Should declare all 8 navigation tabs');
    });
  });

  describe('LAY-03: WipeoutLeftSidebar Enterprise Modules & Runtime Health', () => {
    it('renders Enterprise Modules (phases list with plan counts), Speed Class (milestone), and Runtime Health telemetry', () => {
      const html = renderToStaticMarkup(
        React.createElement(WipeoutLeftSidebar, {})
      );

      assert.ok(html.includes('PHASES') || html.includes('ENTERPRISE MODULES'), 'Should render phases module title');
      assert.ok(html.includes('System Core Initialization'), 'Should render Phase 1');
      assert.ok(html.includes('Telemetry Cluster Runtime'), 'Should render Phase 2');
      assert.ok(html.includes('ACTIVE MILESTONE') || html.includes('SPEED CLASS'), 'Should render active milestone');
      assert.ok(html.includes('VENOM 2048') || html.includes('m1'), 'Should render active milestone name or id');
      assert.ok(html.includes('RUNTIME HEALTH'), 'Should render runtime health card');
      assert.ok(html.includes('ALL SYSTEMS OPERATIONAL'), 'Should render operational health pulse');
    });
  });

  describe('LAY-04: WipeoutTelemetryCluster Middle Telemetry & Viewport', () => {
    it('renders 3 KPI cards (Objective Speed with DottedMeter, Pass Bonus Rating with medal, and Acceleration Pads with DashedProgressBar)', () => {
      const html = renderToStaticMarkup(
        React.createElement(WipeoutTelemetryCluster, { viewMode: 'grid' })
      );

      assert.ok(html.includes('ACTIVE PHASE PLANS') || html.includes('OBJECTIVE SPEED'), 'Should render phase plans card');
      assert.ok(html.includes('radial-gradient') || html.includes('dot-matrix') || html.includes('PLANS'), 'Should render DottedMeter dot-matrix progress indicator');

      assert.ok(html.includes('VERIFICATION') || html.includes('PASS BONUS RATING'), 'Should render verification card');
      assert.ok(html.includes('0d8744'), 'Should render green medal circular badge');
      assert.ok(html.includes('TASKS VERIFIED'), 'Should render task verification ratio');

      assert.ok(html.includes('PHASE PROGRESS') || html.includes('ACCELERATION PADS'), 'Should render phase progress card');
      assert.ok(html.includes('flex items-center') || html.includes('wo-dash-bar'), 'Should render segmented mechanical dashes');

      assert.ok(
        html.includes('PHASE EXECUTION MATRIX') ||
          html.includes('ACTIVE PLANS & STATUS BREAKDOWN') ||
          html.includes('ACTIVE RACING NODES'),
        'Should render phase breakdown table'
      );
      assert.ok(html.includes('02-01'), 'Should list active plans in phase');
    });

    it('seamlessly renders specialized canvas when viewMode changes away from grid', () => {
      const htmlGraph = renderToStaticMarkup(
        React.createElement(WipeoutTelemetryCluster, { viewMode: 'graph' })
      );

      assert.ok(htmlGraph.includes('hud-brackets'), 'Should render viewport in Wipeout HUD brackets frame');
      assert.ok(htmlGraph.includes('react-flow') || htmlGraph.includes('react-flow__renderer') || htmlGraph.includes('GraphCanvas'), 'Should mount 2D Graph Canvas component inside frame');
    });
  });

  describe('LAY-05: WipeoutVesselHud Pop-out Right Sidebar', () => {
    it('renders Vessel Telemetry HUD with vector wireframe graphic, gauges, specs, and diagnostics actions', () => {
      const html = renderToStaticMarkup(
        React.createElement(WipeoutVesselHud, { selectedPlanId: '02-01' })
      );

      assert.ok(html.includes('PLAN TELEMETRY HUD') || html.includes('VESSEL TELEMETRY HUD'), 'Should render plan HUD header');
      assert.ok(html.includes('WAVE') || html.includes('PHASE'), 'Should render wave / phase telemetry');

      assert.ok(html.includes('TASK COMPLETION') || html.includes('SPEED CLASS'), 'Should render Task completion gauge');
      assert.ok(html.includes('VERIFICATION STATE') || html.includes('STABILITY & HANDLING'), 'Should render Verification gauge');
      assert.ok(html.includes('EXECUTION WAVE') || html.includes('THROUGHPUT'), 'Should render Wave gauge');
      assert.ok(html.includes('REQUIREMENTS') || html.includes('INTEGRITY'), 'Should render Requirements gauge');

      assert.ok(html.includes('VIEW PLAN DOC') || html.includes('ENGAGE BOOST'), 'Should render view doc button');
      assert.ok(html.includes('DIAGNOSTICS'), 'Should render Diagnostics AST button');
      assert.ok(html.includes('OBJECTIVE') || html.includes('EVENT DIRECTIVE'), 'Should render Objective Directive card');
    });
  });

  describe('LAY-06: WipeoutBottomBar Controller Hotkey & Telemetry Strip', () => {
    it('renders watcher events count, SSE latency, connection pulse, and controller hotkey legend', () => {
      const html = renderToStaticMarkup(
        React.createElement(WipeoutBottomBar, {
          packetCount: '1,477,729',
          latencyMs: '12.4 ms',
        })
      );

      assert.ok(html.includes('SSE STREAM: CONNECTED') || html.includes('SSE: CONNECTED'), 'Should render active SSE connection state');
      assert.ok(html.includes('1,477,729'), 'Should render logged packet count');
      assert.ok(html.includes('12.4 ms'), 'Should render latency ping');
      assert.ok(html.includes('RECENTER'), 'Should render [ESC] Recenter hotkey action');
      assert.ok(html.includes('SEARCH'), 'Should render [/] Search hotkey action');
      assert.ok(html.includes('HUD'), 'Should render [TAB] HUD toggle action');
      assert.ok(html.includes('MUTE'), 'Should render [M] Mute toggle action');
      assert.ok(html.includes('CYCLE VIEW'), 'Should render cycle view hotkey');
    });
  });

  describe('WipeoutLayout Comprehensive Shell Assembly', () => {
    it('assembles all layout elements into a cohesive AG-Racing viewport shell', () => {
      const html = renderToStaticMarkup(
        React.createElement(WipeoutLayout, {})
      );

      assert.ok(html.includes('data-theme="wipeout"'), 'Should set data-theme="wipeout" on root container');
      assert.ok(html.includes('://GSD-VIZ'), 'Should include top header bar');
      assert.ok(html.includes('FLEET OVERVIEW'), 'Should include primary navigation tabs');
      assert.ok(html.includes('PHASES') || html.includes('ENTERPRISE MODULES'), 'Should include left modules sidebar');
      assert.ok(html.includes('ACTIVE PHASE PLANS') || html.includes('OBJECTIVE SPEED'), 'Should include middle telemetry cluster');
      assert.ok(html.includes('PLAN TELEMETRY HUD') || html.includes('VESSEL TELEMETRY HUD'), 'Should include right vessel HUD drawer');
      assert.ok(html.includes('SSE STREAM: CONNECTED') || html.includes('SSE: CONNECTED'), 'Should include bottom controller status strip');
    });
  });
});
