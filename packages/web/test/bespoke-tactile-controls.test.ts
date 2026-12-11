import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  VuMeter,
  computeNeedleAngle,
  AuditStampBadge,
  ChevronTicker,
  SpeakerGrille,
  RockerSwitch,
} from '../src/components/tactile/index.ts';

describe('Bespoke Themed UI Controls & Tactile Suite (REQ-CTRL-01..04)', () => {
  describe('REQ-CTRL-01: VuMeter analog gauge ballistics & SVG rendering', () => {
    it('computes exact needle angles across calibration scale', () => {
      assert.equal(computeNeedleAngle(0), -45, 'At 0% deflection is -45 degrees');
      assert.equal(computeNeedleAngle(50), 0, 'At 50% deflection is 0 degrees (vertical)');
      assert.equal(computeNeedleAngle(100), 45, 'At 100% deflection is +45 degrees');
      // Clamping bounds
      assert.equal(computeNeedleAngle(-20), -45, 'Negative input clamped to -45');
      assert.equal(computeNeedleAngle(150), 45, 'Overflow input clamped to +45');
    });

    it('renders role="meter" with accessible aria attributes and label', () => {
      const html = renderToString(
        React.createElement(VuMeter, {
          value: 75,
          label: 'MASTER LEVEL',
          sublabel: 'VU -20 TO +3',
        })
      );

      assert.ok(html.includes('role="meter"'), 'Must have role="meter"');
      assert.ok(html.includes('aria-valuenow="75"'), 'Must report aria-valuenow=75');
      assert.ok(html.includes('aria-valuemin="0"'), 'Must report aria-valuemin=0');
      assert.ok(html.includes('aria-valuemax="100"'), 'Must report aria-valuemax=100');
      assert.ok(html.includes('MASTER LEVEL'), 'Must render label text');
      assert.ok(html.includes('VU -20 TO +3'), 'Must render sublabel text');
    });

    it('activates peak overload LED when value >= 85', () => {
      const normalHtml = renderToString(React.createElement(VuMeter, { value: 70 }));
      assert.ok(normalHtml.includes('bg-rose-950/60 opacity-40'), 'Peak LED must be idle below 85%');

      const peakHtml = renderToString(React.createElement(VuMeter, { value: 90 }));
      assert.ok(peakHtml.includes('bg-rose-500 shadow-[0_0_8px_#f43f5e]'), 'Peak LED must illuminate red at >= 85%');
    });
  });

  describe('REQ-CTRL-02: AuditStampBadge forensic editorial stamp', () => {
    it('renders preset stamp variants with matching labels and colors', () => {
      const passedHtml = renderToString(React.createElement(AuditStampBadge, { variant: 'PASSED' }));
      assert.ok(passedHtml.includes('PASSED'), 'Must render PASSED');
      assert.ok(passedHtml.includes('emerald'), 'PASSED must use emerald ink');

      const auditHtml = renderToString(React.createElement(AuditStampBadge, { variant: 'AUDITED' }));
      assert.ok(auditHtml.includes('AUDITED'), 'Must render AUDITED');
      assert.ok(auditHtml.includes('sky'), 'AUDITED must use sky ink');

      const confHtml = renderToString(React.createElement(AuditStampBadge, { variant: 'CONFIDENTIAL' }));
      assert.ok(confHtml.includes('CONFIDENTIAL'), 'Must render CONFIDENTIAL');
      assert.ok(confHtml.includes('rose'), 'CONFIDENTIAL must use rose ink');

      const draftHtml = renderToString(React.createElement(AuditStampBadge, { variant: 'DRAFT' }));
      assert.ok(draftHtml.includes('DRAFT'), 'Must render DRAFT');
      assert.ok(draftHtml.includes('slate'), 'DRAFT must use slate ink');
    });

    it('renders custom text, subtext, and rotation angle', () => {
      const html = renderToString(
        React.createElement(AuditStampBadge, {
          variant: 'CUSTOM',
          text: 'SOVEREIGN CERTIFIED',
          subtext: 'REF: 2026-X9',
          rotateDeg: -5,
        })
      );

      assert.ok(html.includes('SOVEREIGN CERTIFIED'), 'Must render custom text');
      assert.ok(html.includes('REF: 2026-X9'), 'Must render subtext');
      assert.ok(html.includes('rotate(-5deg)'), 'Must apply rotation angle');
      assert.ok(html.includes('role="status"'), 'Must have role="status"');
    });
  });

  describe('REQ-CTRL-03: ChevronTicker tactical console track', () => {
    it('renders correct count of glyphs with active highlighting', () => {
      const html = renderToString(
        React.createElement(ChevronTicker, {
          count: 8,
          activeCount: 3,
          glyph: 'chevron',
        })
      );

      assert.ok(html.includes('role="status"'), 'Must have role="status"');
      assert.ok(html.includes('Status Ticker: 3 of 8 active'), 'Must report active count');
      assert.ok(html.includes('▲'), 'Must render chevron glyph');
    });

    it('supports arrow, block, and dot glyph styles', () => {
      const arrowHtml = renderToString(React.createElement(ChevronTicker, { glyph: 'arrow' }));
      assert.ok(arrowHtml.includes('›'), 'Must render arrow glyph');

      const blockHtml = renderToString(React.createElement(ChevronTicker, { glyph: 'blocks' }));
      assert.ok(blockHtml.includes('■'), 'Must render block glyph');

      const dotHtml = renderToString(React.createElement(ChevronTicker, { glyph: 'dots' }));
      assert.ok(dotHtml.includes('●'), 'Must render dot glyph');
    });
  });

  describe('REQ-CTRL-04: SpeakerGrille & RockerSwitch appliance controls', () => {
    it('SpeakerGrille renders specified aperture matrix grid', () => {
      const html = renderToString(
        React.createElement(SpeakerGrille, { rows: 4, cols: 8, dotSize: 5, gap: 4 })
      );

      assert.ok(html.includes('repeat(8, 5px)'), 'Grid columns must match cols=8 and dotSize=5px');
      assert.ok(html.includes('repeat(4, 5px)'), 'Grid rows must match rows=4 and dotSize=5px');
      assert.ok(html.includes('gap:4px') || html.includes('gap: 4px'), 'Grid gap must match gap=4px');
      assert.ok(html.includes('role="presentation"'), 'Must have role="presentation"');
    });

    it('RockerSwitch implements role="switch" with accessible checked state and labels', () => {
      const onHtml = renderToString(
        React.createElement(RockerSwitch, {
          checked: true,
          onChange: () => {},
          label: 'POWER TELEMETRY',
          sublabel: 'MAIN BUS RELAY',
        })
      );

      assert.ok(onHtml.includes('role="switch"'), 'Must have role="switch"');
      assert.ok(onHtml.includes('aria-checked="true"'), 'Must have aria-checked="true"');
      assert.ok(onHtml.includes('POWER TELEMETRY'), 'Must render label');
      assert.ok(onHtml.includes('MAIN BUS RELAY'), 'Must render sublabel');
      assert.ok(onHtml.includes('bg-[#eb8008]'), 'Must render active signal indicator dot');

      const offHtml = renderToString(
        React.createElement(RockerSwitch, {
          checked: false,
          onChange: () => {},
        })
      );
      assert.ok(offHtml.includes('aria-checked="false"'), 'Must have aria-checked="false"');
    });
  });
});
