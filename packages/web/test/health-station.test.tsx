import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { HealthBadge } from '../src/components/health/HealthBadge.tsx';
import { HealthStationModal } from '../src/components/health/HealthStationModal.tsx';

describe('Health Station Frontend Components', () => {
  it('renders HealthBadge with healthy score and label', () => {
    const html = renderToString(<HealthBadge score={95} status="healthy" />);
    assert.ok(html.includes('95'));
    assert.ok(html.includes('HEALTHY'));
    assert.ok(html.includes('text-emerald-500'));
  });

  it('renders HealthBadge with critical degraded score', () => {
    const html = renderToString(<HealthBadge score={45} status="critical" />);
    assert.ok(html.includes('45'));
    assert.ok(html.includes('CRITICAL'));
    assert.ok(html.includes('text-rose-500'));
  });

  it('renders HealthStationModal structure when isOpen is true', () => {
    const html = renderToString(
      <HealthStationModal isOpen={true} onClose={() => {}} />
    );
    assert.ok(html.includes('GSD Health Station &amp; Diagnostics') || html.includes('GSD Health Station & Diagnostics'));
    assert.ok(html.includes('Overview'));
    assert.ok(html.includes('Drift &amp; Anomalies') || html.includes('Drift & Anomalies'));
    assert.ok(html.includes('1-Click Remediation'));
  });

  it('returns empty when HealthStationModal isOpen is false', () => {
    const html = renderToString(
      <HealthStationModal isOpen={false} onClose={() => {}} />
    );
    assert.equal(html, '');
  });
});
