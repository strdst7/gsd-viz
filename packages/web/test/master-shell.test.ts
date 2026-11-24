import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { ViewModeTabs, TABS } from '../src/components/layout/ViewModeTabs.tsx';
import { PlanInspectorDrawer } from '../src/components/drawer/PlanInspectorDrawer.tsx';
import { BottomTelemetryBar } from '../src/components/layout/BottomTelemetryBar.tsx';
import { Header } from '../src/components/layout/Header.tsx';
import { MasterLayout } from '../src/components/layout/MasterLayout.tsx';
import { useProjectStore } from '../src/store/project-store.ts';

describe('Unified Master Shell & View Parity Tests (SHL-01 through SHL-05)', () => {
  it('SHL-01: MasterLayout renders without crashing across standard and geometric themes', () => {
    const themes = ['obsidian', 'paper', 'cyberpunk', 'blueprint', 'terminal', 'wipeout_light', 'wipeout_dark'] as const;

    for (const theme of themes) {
      useProjectStore.getState().setTheme(theme);
      const html = renderToString(
        React.createElement(MasterLayout, { onOpenPalette: () => {} })
      );
      assert.ok(html.length > 0, `MasterLayout should render non-empty HTML for theme ${theme}`);
      assert.match(html, /Universal Bottom Telemetry Bar/i);
    }
  });

  it('SHL-02: ViewModeTabs supports all 10 unified views including Fleet Hub', () => {
    const html = renderToString(
      React.createElement(ViewModeTabs, {
        activeView: 'fleet',
        onViewChange: () => {},
      })
    );

    assert.ok(html.includes('Fleet Hub'));
    assert.ok(html.includes('2D Graph'));
    assert.ok(html.includes('3D Cosmos'));
    assert.ok(html.includes('Macro DAG'));
    assert.ok(html.includes('Grid View'));
    assert.ok(html.includes('Kanban'));
    assert.ok(html.includes('Gantt Timeline'));
    assert.ok(html.includes('Workload'));
    assert.ok(html.includes('Tree'));
    assert.ok(html.includes('List'));
    assert.equal(TABS.length, 10);
  });

  it('SHL-03: PlanInspectorDrawer renders plan telemetry HUD when open', () => {
    // When closed, returns null
    const closedHtml = renderToString(
      React.createElement(PlanInspectorDrawer, {
        isOpen: false,
        onClose: () => {},
      })
    );
    assert.equal(closedHtml, '');

    // When open, renders inspector HUD
    const openHtml = renderToString(
      React.createElement(PlanInspectorDrawer, {
        isOpen: true,
        onClose: () => {},
      })
    );
    assert.ok(openHtml.includes('Plan Telemetry'));
  });

  it('SHL-04: BottomTelemetryBar renders SSE status, latency, and audio hotkey', () => {
    const html = renderToString(
      React.createElement(BottomTelemetryBar, {
        onToggleHud: () => {},
      })
    );

    assert.ok(html.includes('SSE:'));
    assert.ok(html.includes('Tab'));
    assert.ok(html.includes('Plan HUD'));
    assert.ok(html.includes('MUTED') || html.includes('AUDIO ON'));
  });

  it('SHL-05: Header contains workspace scanner trigger and plan HUD button', () => {
    const html = renderToString(
      React.createElement(Header, {
        onOpenPalette: () => {},
        onToggleHud: () => {},
      })
    );

    assert.ok(html.includes('Scan Workspace / Switch Repositories'));
    assert.ok(html.includes('Toggle Plan Telemetry HUD'));
  });
});
