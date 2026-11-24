import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { HarnessBadge } from '../src/components/provenance/HarnessBadge.tsx';
import { FlightRecorderView } from '../src/components/provenance/FlightRecorderView.tsx';

describe('Flight Recorder & Provenance Frontend Components', () => {
  it('renders HarnessBadge with appropriate labels and classes', () => {
    const htmlAntigravity = renderToString(<HarnessBadge harness="antigravity" />);
    assert.ok(htmlAntigravity.includes('Antigravity'));
    assert.ok(htmlAntigravity.includes('text-purple-400'));

    const htmlClaude = renderToString(<HarnessBadge harness="claude" />);
    assert.ok(htmlClaude.includes('Claude Code'));
    assert.ok(htmlClaude.includes('text-amber-400'));

    const htmlOpenCode = renderToString(<HarnessBadge harness="opencode" />);
    assert.ok(htmlOpenCode.includes('OpenCode'));
    assert.ok(htmlOpenCode.includes('text-emerald-400'));
  });

  it('renders FlightRecorderView shell cleanly', () => {
    const html = renderToString(<FlightRecorderView />);
    assert.ok(html.includes('Poly-Harness Flight Recorder'));
    assert.ok(html.includes('Filter Harness:'));
    assert.ok(html.includes('Filter commits, phases...'));
  });
});
