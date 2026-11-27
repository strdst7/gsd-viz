import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { GraphPluginRegistry } from '../src/components/graph/plugins/registry.ts';
import type { IGraphPlugin } from '../src/components/graph/plugins/types.ts';
import React from 'react';

const DummyIcon = () => null;

describe('GraphPluginRegistry', () => {
  beforeEach(() => {
    GraphPluginRegistry.clear();
  });

  it('registers and retrieves plugins correctly', () => {
    const dummyPlugin: IGraphPlugin = {
      id: 'test-graph',
      label: 'Test Graph',
      icon: DummyIcon as any,
      component: () => React.createElement('div', null, 'Test Graph Component'),
      order: 10,
    };

    GraphPluginRegistry.register(dummyPlugin);
    assert.equal(GraphPluginRegistry.has('test-graph'), true);
    assert.deepEqual(GraphPluginRegistry.get('test-graph'), dummyPlugin);
  });

  it('sorts plugins by order property', () => {
    GraphPluginRegistry.register({
      id: 'p2',
      label: 'Plugin 2',
      icon: DummyIcon as any,
      component: () => null,
      order: 20,
    });
    GraphPluginRegistry.register({
      id: 'p1',
      label: 'Plugin 1',
      icon: DummyIcon as any,
      component: () => null,
      order: 5,
    });
    GraphPluginRegistry.register({
      id: 'p3',
      label: 'Plugin 3',
      icon: DummyIcon as any,
      component: () => null,
      order: 30,
    });

    const all = GraphPluginRegistry.getAll();
    assert.equal(all.length, 3);
    assert.equal(all[0].id, 'p1');
    assert.equal(all[1].id, 'p2');
    assert.equal(all[2].id, 'p3');
  });

  it('notifies subscribers on register and unregister', () => {
    let notifyCount = 0;
    const unsub = GraphPluginRegistry.subscribe((plugins) => {
      notifyCount++;
    });

    GraphPluginRegistry.register({
      id: 'notif-test',
      label: 'Notif Test',
      icon: DummyIcon as any,
      component: () => null,
    });

    assert.equal(notifyCount, 1);

    GraphPluginRegistry.unregister('notif-test');
    assert.equal(notifyCount, 2);
    assert.equal(GraphPluginRegistry.has('notif-test'), false);

    unsub();
    GraphPluginRegistry.register({
      id: 'ignored',
      label: 'Ignored',
      icon: DummyIcon as any,
      component: () => null,
    });
    assert.equal(notifyCount, 2);
  });
});
