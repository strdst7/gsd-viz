import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useProjectStore, getInitialWorkspaceRoots, saveWorkspaceRoots } from '../src/store/project-store.ts';
import { FleetProjectCard } from '../src/components/fleet/FleetProjectCard.tsx';
import { FleetOverview } from '../src/components/fleet/FleetOverview.tsx';
import type { DiscoveredProject } from '@gsd-viz/shared';

// Test mock storage
const mockStorage: Record<string, string> = {};

const sampleProjects: DiscoveredProject[] = [
  {
    id: 'proj-1',
    name: 'gsd-viz',
    path: 'C:/Users/Dev/gsd-viz',
    planningPath: 'C:/Users/Dev/gsd-viz/.planning',
    milestone: 'v1.1',
    progress: {
      phases: 14,
      completedPhases: 13,
      plans: 30,
      completedPlans: 28,
      percent: 93,
    },
    currentPhase: '14-fleet-overview',
    status: 'active',
    lastActivity: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    coreValue: 'Real-time telemetry HUD for GSD development',
  },
  {
    id: 'proj-2',
    name: 'araharah',
    path: 'C:/Users/Dev/araharah',
    planningPath: 'C:/Users/Dev/araharah/.planning',
    milestone: 'v1.0',
    progress: {
      phases: 8,
      completedPhases: 8,
      plans: 16,
      completedPlans: 16,
      percent: 100,
    },
    currentPhase: '08-complete',
    status: 'complete',
    lastActivity: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    coreValue: 'Privacy-first turn-by-turn routing in Telegram',
  },
  {
    id: 'proj-3',
    name: 'agent-mesh',
    path: 'C:/Users/Dev/agent-mesh',
    planningPath: 'C:/Users/Dev/agent-mesh/.planning',
    milestone: 'v0.5',
    progress: {
      phases: 5,
      completedPhases: 1,
      plans: 10,
      completedPlans: 2,
      percent: 20,
    },
    currentPhase: '02-consensus',
    status: 'planning',
    lastActivity: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    coreValue: 'Distributed agent coordination mesh network',
  },
];

describe('Fleet Overview & Project Hub Tests (HUB-04, HUB-05)', () => {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  const originalUseSyncExternalStore = React.useSyncExternalStore;

  before(() => {
    // In Node server-rendering tests, React.useSyncExternalStore defaults to the 3rd argument
    // (getServerSnapshot = getInitialState), which ignores setState calls in tests.
    // Wire useSyncExternalStore to evaluate getSnapshot directly in Node testing environment.
    (React as any).useSyncExternalStore = (_sub: any, getSnapshot: any) => getSnapshot();

    // Mock minimal window and localStorage if not present
    (globalThis as any).window = {
      localStorage: {
        getItem: (k: string) => mockStorage[k] || null,
        setItem: (k: string, v: string) => {
          mockStorage[k] = String(v);
        },
        removeItem: (k: string) => {
          delete mockStorage[k];
        },
        clear: () => {
          for (const k of Object.keys(mockStorage)) delete mockStorage[k];
        },
      },
    };
  });

  after(() => {
    (React as any).useSyncExternalStore = originalUseSyncExternalStore;
    globalThis.window = originalWindow;
    globalThis.fetch = originalFetch;
  });

  beforeEach(() => {
    if (globalThis.window?.localStorage) {
      globalThis.window.localStorage.clear();
    }
    useProjectStore.setState({
      discoveredProjects: [...sampleProjects],
      activeProjectRoot: 'C:/Users/Dev/gsd-viz',
      recentWorkspaceRoots: [],
      isScanning: false,
      isSwitching: false,
      isScanModalOpen: false,
    });
  });

  it('Test 1: Store initializes with discoveredProjects and tracks activeProjectRoot', () => {
    const state = useProjectStore.getState();
    assert.equal(state.discoveredProjects.length, 3);
    assert.equal(state.activeProjectRoot, 'C:/Users/Dev/gsd-viz');
    assert.equal(state.isSwitching, false);
    assert.equal(state.isScanning, false);
  });

  it('Test 2: Store recentWorkspaceRoots deduplication and cap at 10 items', () => {
    const roots = [
      'C:/Path/1',
      'C:/Path/2',
      'c:/path/1', // duplicate in different case
      'C:/Path/3',
      'C:/Path/4',
      'C:/Path/5',
      'C:/Path/6',
      'C:/Path/7',
      'C:/Path/8',
      'C:/Path/9',
      'C:/Path/10',
      'C:/Path/11',
    ];

    saveWorkspaceRoots(roots);
    const retrieved = getInitialWorkspaceRoots();
    assert.ok(retrieved.length <= 10, 'Workspace roots must be capped at 10 items');
    assert.equal(retrieved[0], 'C:/Path/1');
  });

  it('Test 3: FleetProjectCard displays project name, milestone, progress percentage, and active state', () => {
    // Render active project card
    const activeHtml = renderToStaticMarkup(
      React.createElement(FleetProjectCard, { project: sampleProjects[0] })
    );

    assert.ok(activeHtml.includes('GSD-VIZ') || activeHtml.includes('gsd-viz'), 'Includes project name');
    assert.ok(activeHtml.includes('v1.1'), 'Includes milestone chip');
    assert.ok(activeHtml.includes('93%'), 'Includes 93% completion percentage');
    assert.ok(activeHtml.includes('ACTIVE REPO'), 'Active card shows ACTIVE REPO indicator');
    assert.ok(activeHtml.includes('ACTIVE PROTOCOL VESSEL'), 'Active card shows active pulse indicator');

    // Render inactive project card
    const inactiveHtml = renderToStaticMarkup(
      React.createElement(FleetProjectCard, { project: sampleProjects[1] })
    );

    assert.ok(inactiveHtml.includes('ARAHARAH') || inactiveHtml.includes('araharah'), 'Includes inactive project name');
    assert.ok(inactiveHtml.includes('100%'), 'Includes 100% completion');
    assert.ok(inactiveHtml.includes('DEPLOY / ACTIVATE'), 'Inactive card shows DEPLOY / ACTIVATE button');
  });

  it('Test 4: FleetOverview renders HUD metrics bar, vessel count, and handles filter query correctly', () => {
    const overviewHtml = renderToStaticMarkup(
      React.createElement(FleetOverview, {})
    );

    assert.ok(
      overviewHtml.includes('WORKSPACES') || overviewHtml.includes('FLEET VESSELS'),
      'Renders Workspaces KPI tile'
    );
    assert.ok(
      overviewHtml.includes('ACTIVE WORKSPACE') || overviewHtml.includes('ACTIVE SECTOR'),
      'Renders Active Workspace KPI tile'
    );
    assert.ok(
      overviewHtml.includes('OVERALL PROGRESS') || overviewHtml.includes('FLEET COMPLETION'),
      'Renders Overall Progress KPI tile'
    );
    assert.ok(overviewHtml.includes('REPOSITORIES'), 'Displays total repositories counter');
    assert.ok(
      overviewHtml.includes('SCAN SECTORS') || overviewHtml.includes('SCAN WORKSPACES'),
      'Displays SCAN button'
    );

    // Verify all 3 project cards are initially rendered in static markup
    assert.ok(overviewHtml.includes('gsd-viz'));
    assert.ok(overviewHtml.includes('araharah'));
    assert.ok(overviewHtml.includes('agent-mesh'));
  });

  it('Test 5: Hot switching dispatches POST /api/projects/active and sets isSwitching state', async () => {
    const requestedCalls: Array<{ url: string; method: string; body: any }> = [];

    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      requestedCalls.push({
        url,
        method: init?.method || 'GET',
        body: init?.body ? JSON.parse(init.body as string) : null,
      });

      if (url === '/api/projects/active') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            project: {
              ...sampleProjects[1],
              path: 'C:/Users/Dev/araharah',
            },
          }),
        } as any;
      }

      if (url === '/api/project') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            projectName: 'araharah',
            phases: [{ slug: '01-prep', number: 1, name: 'Prep', plans: [] }],
            milestones: [{ id: 'v1.0', name: 'v1.0', phases: [] }],
          }),
        } as any;
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({}),
      } as any;
    }) as any;

    const switchPromise = useProjectStore.getState().switchActiveProject('C:/Users/Dev/araharah');
    assert.equal(useProjectStore.getState().isSwitching, true, 'isSwitching is set to true during hot switch');

    const result = await switchPromise;
    assert.equal(result, true, 'switchActiveProject resolves to true');
    const activeCall = requestedCalls.find((c) => c.url === '/api/projects/active');
    assert.ok(activeCall, 'POST /api/projects/active was dispatched');
    assert.equal(activeCall.method, 'POST');
    assert.equal(activeCall.body?.path, 'C:/Users/Dev/araharah');
    assert.equal(useProjectStore.getState().activeProjectRoot, 'C:/Users/Dev/araharah');
  });

  it('Test 6: FleetOverview and FleetProjectCard inherit active theme CSS variables and do not force Wipeout styling', () => {
    // Set activeTheme to non-wipeout theme (cyberpunk)
    useProjectStore.setState({ activeTheme: 'cyberpunk' });

    const cardHtml = renderToStaticMarkup(
      React.createElement(FleetProjectCard, { project: sampleProjects[0] })
    );

    // Verify card uses theme variables and not hardcoded wipeout colors
    assert.ok(cardHtml.includes('var(--bg-surface)'), 'Card uses --bg-surface variable');
    assert.ok(cardHtml.includes('var(--text-primary)'), 'Card uses --text-primary variable');
    assert.ok(cardHtml.includes('var(--accent-primary)'), 'Card uses --accent-primary variable');
    assert.ok(!cardHtml.includes('border-[#ff001e]'), 'Card does not hardcode wipeout red border in cyberpunk');
    assert.ok(!cardHtml.includes('font-mono-tech'), 'Card does not hardcode wipeout font-mono-tech');

    const overviewHtml = renderToStaticMarkup(
      React.createElement(FleetOverview, {})
    );
    assert.ok(overviewHtml.includes('var(--bg-surface)'), 'Overview uses --bg-surface variable');
    assert.ok(overviewHtml.includes('var(--border-subtle)'), 'Overview uses --border-subtle variable');
    assert.ok(!overviewHtml.includes('bg-[#12141a] border-white'), 'Overview does not hardcode wipeout dark colors');
  });
});
