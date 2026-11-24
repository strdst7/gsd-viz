import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  HudFrame,
  CadCrosshairs,
  DiagnosticCallout,
  ChamferCard,
  PolygonTab,
  MechanicalToggle,
} from '../src/components/ui/morph/index.ts';

describe('HUD Instrumentation Primitives (REQ-PRIM-04, REQ-PRIM-05)', () => {
  describe('HudFrame (REQ-PRIM-04)', () => {
    it('renders title, stamp, and children in technical geometry', () => {
      const html = renderToStaticMarkup(
        React.createElement(
          HudFrame,
          {
            geometry: 'technical',
            title: 'MODULE DIAGNOSTICS',
            stamp: 'SYS-DIAG: 0x4F',
            brackets: true,
          },
          'Inner Content'
        )
      );

      assert.ok(html.includes('MODULE DIAGNOSTICS'), 'must render title');
      assert.ok(html.includes('SYS-DIAG: 0x4F'), 'must render stamp');
      assert.ok(html.includes('Inner Content'), 'must render children');
      assert.ok(html.includes('border-top:2px solid var(--accent-primary)'), 'must render technical corner bracket');
    });

    it('renders CadCrosshairs when crosshairs={true}', () => {
      const html = renderToStaticMarkup(
        React.createElement(HudFrame, { geometry: 'cad', crosshairs: true }, 'CAD Content')
      );
      assert.ok(html.includes('<svg'), 'must render crosshairs SVG');
      assert.ok(html.includes('CAD Content'));
    });
  });

  describe('CadCrosshairs (REQ-PRIM-04)', () => {
    it('renders SVG with vector-effect="non-scaling-stroke" and reticle elements', () => {
      const html = renderToStaticMarkup(
        React.createElement(CadCrosshairs, { size: 32, label: '+00:00' })
      );

      assert.ok(html.includes('<svg'), 'must output SVG');
      assert.ok(html.includes('vector-effect="non-scaling-stroke"'), 'must use non-scaling-stroke');
      assert.ok(html.includes('<circle'), 'must include center reticle ring');
      assert.ok(html.includes('+00:00'), 'must render telemetry label');
    });
  });

  describe('DiagnosticCallout (REQ-PRIM-05)', () => {
    it('renders 45° dogleg SVG path, anchor circle, and formatted register address', () => {
      const html = renderToStaticMarkup(
        React.createElement(DiagnosticCallout, {
          label: 'MEMORY REG',
          register: '0x7F2A',
          status: 'nominal',
        })
      );

      assert.ok(html.includes('role="status"'), 'must declare role="status"');
      assert.ok(html.includes('<circle'), 'must render anchor point');
      assert.ok(html.includes('<path'), 'must render dogleg leader line');
      assert.ok(html.includes('MEMORY REG'), 'must display callout label');
      assert.ok(html.includes('0x7F2A'), 'must display register address');
      assert.ok(html.includes('bg-emerald-400'), 'must render nominal green pip');
    });

    it('renders status color variants properly', () => {
      const critHtml = renderToStaticMarkup(
        React.createElement(DiagnosticCallout, { label: 'CRITICAL FAULT', status: 'critical' })
      );
      assert.ok(critHtml.includes('bg-red-400'), 'critical must render red pip');

      const warnHtml = renderToStaticMarkup(
        React.createElement(DiagnosticCallout, { label: 'WARNING DETECTED', status: 'warning' })
      );
      assert.ok(warnHtml.includes('bg-amber-400'), 'warning must render amber pip');
    });
  });

  describe('Public Primitives Export Suite', () => {
    it('exports all 6 polymorphic primitives from morph/index.ts', () => {
      assert.equal(typeof ChamferCard, 'function', 'ChamferCard must be exported');
      assert.equal(typeof PolygonTab, 'function', 'PolygonTab must be exported');
      assert.equal(typeof MechanicalToggle, 'function', 'MechanicalToggle must be exported');
      assert.equal(typeof HudFrame, 'function', 'HudFrame must be exported');
      assert.equal(typeof CadCrosshairs, 'function', 'CadCrosshairs must be exported');
      assert.equal(typeof DiagnosticCallout, 'function', 'DiagnosticCallout must be exported');
    });
  });
});
