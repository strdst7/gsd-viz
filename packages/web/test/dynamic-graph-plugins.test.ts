import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { GraphPluginRegistry } from '../src/components/graph/plugins/registry.ts';
import { ViewModeTabs } from '../src/components/layout/ViewModeTabs.tsx';
import { GraphPluginErrorBoundary } from '../src/components/graph/plugins/GraphPluginErrorBoundary.tsx';

describe('Dynamic Graph Plugin System (Phase 39 Integration)', () => {
  it('renders ViewModeTabs containing default registered graph plugins', () => {
    const html = renderToString(
      React.createElement(ViewModeTabs, {
        activeView: 'graph',
        onViewChange: () => {},
      })
    );

    assert.ok(html.includes('Fleet Hub'));
    assert.ok(html.includes('2D Graph'));
    assert.ok(html.includes('Macro DAG'));
    assert.ok(html.includes('3D Cosmos'));
    assert.ok(html.includes('Flight Recorder'));
  });

  it('dynamically adapts when a custom graph plugin is registered', () => {
    GraphPluginRegistry.register({
      id: 'custom-force',
      label: 'Force Sim',
      icon: (() => null) as any,
      component: () => null,
      order: 15,
    });

    const html = renderToString(
      React.createElement(ViewModeTabs, {
        activeView: 'custom-force',
        onViewChange: () => {},
      })
    );

    assert.ok(html.includes('Force Sim'), 'Should include dynamically registered plugin label');
    GraphPluginRegistry.unregister('custom-force');
  });

  it('GraphPluginErrorBoundary catches render errors and renders themed fault HUD', () => {
    // In React 18/19 SSR, Error Boundaries do not catch during renderToString unless client-rendered.
    // We test getDerivedStateFromError and rendering fallback directly.
    const errorState = GraphPluginErrorBoundary.getDerivedStateFromError(
      new Error('Synthetic WebGL Context Lost')
    );
    assert.equal(errorState.hasError, true);
    assert.equal(errorState.error?.message, 'Synthetic WebGL Context Lost');

    const boundary = new GraphPluginErrorBoundary({
      pluginId: 'macro-fault-test',
      pluginName: 'Macro Fault Test',
      children: null,
    });
    boundary.state = errorState;
    const html = renderToString(boundary.render() as any);

    assert.ok(html.includes('GRAPH TELEMETRY SYSTEM FAULT'));
    assert.ok(html.includes('Synthetic WebGL Context Lost'));
    assert.ok(html.includes('REINITIALIZE RENDERER'));
  });
});
