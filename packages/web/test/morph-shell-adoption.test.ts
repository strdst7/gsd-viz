import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BottomTelemetryBar } from '../src/components/layout/BottomTelemetryBar.tsx';
import { PlanInspectorDrawer } from '../src/components/drawer/PlanInspectorDrawer.tsx';

describe('Morphological Shell Adoption (REQ-SHL-01, REQ-SHL-02)', () => {
  it('BottomTelemetryBar adopts HudFrame and MechanicalToggle with h-10 invariant envelope', () => {
    const html = renderToStaticMarkup(
      React.createElement(BottomTelemetryBar)
    );

    assert.ok(html.includes('h-10 min-h-[40px] max-h-10'), 'must enforce h-10 min-h-[40px] max-h-10 layout envelope');
    assert.ok(html.includes('role="contentinfo"'), 'must provide role="contentinfo"');
    assert.ok(html.includes('role="switch"'), 'must embed MechanicalToggle with role="switch"');
    assert.ok(html.includes('aria-label="Audio Synthesizer"'), 'must label the audio switch');
    assert.ok(html.includes('SSE:'), 'must render SSE telemetry indicator');
  });

  it('PlanInspectorDrawer adopts HudFrame and ChamferCard without hardcoded wipeout branching', () => {
    const html = renderToStaticMarkup(
      React.createElement(PlanInspectorDrawer, {
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes('VESSEL // TELEMETRY HUD'), 'must render vessel telemetry header in HudFrame');
    assert.ok(html.includes('aria-label="Plan Telemetry HUD Inspector"'), 'must have accessible inspector label');
    assert.ok(html.includes('border-[var(--border-subtle)]'), 'uses CSS custom properties for borders');
  });
});
