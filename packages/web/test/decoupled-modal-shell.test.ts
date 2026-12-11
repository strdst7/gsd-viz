import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HealthStationModal } from '../src/components/health/HealthStationModal.tsx';
import { CommandPalette } from '../src/components/palette/CommandPalette.tsx';
import { CreatePhaseModal } from '../src/components/workbench/CreatePhaseModal.tsx';
import { useProjectStore } from '../src/store/project-store.ts';

describe('Decoupled Modal Shell Pattern (REQ-SHL-03)', () => {
  it('HealthStationModal renders decoupled visual background shell without clipping container', () => {
    const html = renderToStaticMarkup(
      React.createElement(HealthStationModal, {
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes('role="dialog"'), 'must have role="dialog"');
    assert.ok(html.includes('aria-modal="true"'), 'must have aria-modal="true"');
    assert.ok(html.includes('pointer-events-none z-0'), 'must render absolute pointer-events-none background shell');
    assert.ok(html.includes('relative z-10 flex flex-col flex-1'), 'must render interactive foreground container with positive z-index');
    assert.ok(!html.includes('clip-path') || html.includes('pointer-events-none'), 'clip-path if present must only exist on pointer-events-none background');
  });

  it('CommandPalette renders decoupled visual background shell without clipping container', () => {
    const html = renderToStaticMarkup(
      React.createElement(CommandPalette, {
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes('role="dialog"'), 'must have role="dialog"');
    assert.ok(html.includes('aria-modal="true"'), 'must have aria-modal="true"');
    assert.ok(html.includes('pointer-events-none z-0'), 'must render absolute pointer-events-none background shell');
    assert.ok(html.includes('relative z-10 flex flex-col flex-1'), 'must render interactive foreground container with positive z-index');
  });

  it('CreatePhaseModal renders decoupled visual background shell without clipping container', () => {
    const html = renderToStaticMarkup(
      React.createElement(CreatePhaseModal, {
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes('role="dialog"'), 'must have role="dialog"');
    assert.ok(html.includes('aria-modal="true"'), 'must have aria-modal="true"');
    assert.ok(html.includes('pointer-events-none z-0'), 'must render absolute pointer-events-none background shell');
    assert.ok(html.includes('relative z-10 flex flex-col flex-1'), 'must render interactive foreground container with positive z-index');
  });

  it('renders morph-card-carrier when active theme is chamfered', () => {
    const originalTheme = useProjectStore.getState().activeTheme;
    try {
      useProjectStore.setState({ activeTheme: 'wipeout_dark' });
      const html = renderToStaticMarkup(
        React.createElement(CreatePhaseModal, {
          isOpen: true,
          onClose: () => {},
        })
      );
      assert.ok(html.includes('morph-card-carrier'), 'must render morph-card-carrier when theme is chamfered');
    } finally {
      useProjectStore.setState({ activeTheme: originalTheme });
    }
  });
});
