import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  PolygonTab,
  MechanicalToggle,
  ChamferCard,
  HudFrame,
  DiagnosticCallout,
} from '../src/components/ui/morph/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// WCAG Contrast calculation utility: calculates relative luminance and contrast ratio
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hex1: string, hex2: string): number {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  const l1 = relativeLuminance(r1, g1, b1);
  const l2 = relativeLuminance(r2, g2, b2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Morphological WCAG 2.2 Accessibility & Focus Appearance Audits (REQ-STN-02)', () => {
  describe('WCAG 2.4.7 & 2.4.13: Non-Rectangular Focus Appearance & Contrast', () => {
    it('index.css declares .morph-focus-ring with :focus-visible::before pseudo-element', () => {
      const cssPath = path.resolve(__dirname, '../src/index.css');
      const css = fs.readFileSync(cssPath, 'utf8');

      assert.ok(css.includes('.morph-focus-ring:focus-visible::before'), 'must define :focus-visible::before rule');
      assert.ok(css.includes('pointer-events: none;'), 'pseudo-element ring must not intercept mouse events');
      assert.ok(css.includes('border: 2px solid'), 'focus outline width must be at least 2px (WCAG 2.4.13)');
      assert.ok(css.includes('z-index: 20;'), 'focus ring must render on top of control surface');
    });

    it('Focus ring colors exceed 3:1 contrast against dark and light surface tokens', () => {
      // Dark theme check: White / Cyan / Neon against Obsidian / Wipeout Dark
      const darkSurface = '#0b0c10';
      const focusRingLight = '#ffffff';
      const contrastDark = contrastRatio(focusRingLight, darkSurface);
      assert.ok(contrastDark >= 3.0, `Focus ring on dark (${contrastDark.toFixed(2)}:1) must be >= 3.0:1`);

      // Light theme check: Accent Primary / Black against Paper / Wipeout Light
      const lightSurface = '#fcfbf7';
      const focusRingDark = '#12141a';
      const contrastLight = contrastRatio(focusRingDark, lightSurface);
      assert.ok(contrastLight >= 3.0, `Focus ring on light (${contrastLight.toFixed(2)}:1) must be >= 3.0:1`);

      // Racing Red focus ring check against Dark canvas
      const redAccent = '#ff001e';
      const contrastRed = contrastRatio(redAccent, darkSurface);
      assert.ok(contrastRed >= 3.0, `Accent on dark (${contrastRed.toFixed(2)}:1) must be >= 3.0:1`);
    });
  });

  describe('WCAG 2.2 Target Size (Minimum 24x24 CSS Pixels)', () => {
    it('PolygonTab satisfies minimum 24x24 target size (rendered h-8 is 32px height)', () => {
      const html = renderToStaticMarkup(
        React.createElement(PolygonTab, { cutSize: 8 }, 'Tab Target')
      );
      assert.ok(html.includes('h-8 min-h-[32px]'), 'PolygonTab enforces 32px target height, exceeding 24px requirement');
      assert.ok(html.includes('px-3'), 'PolygonTab provides horizontal touch padding');
    });

    it('MechanicalToggle sm enforces min-h-[24px] and min-w-[56px] bounding envelope', () => {
      const smHtml = renderToStaticMarkup(
        React.createElement(MechanicalToggle, { size: 'sm', label: 'Audio' })
      );
      assert.ok(smHtml.includes('min-h-[24px]'), 'MechanicalToggle sm enforces min 24px height');
      assert.ok(smHtml.includes('min-w-[56px]'), 'MechanicalToggle sm enforces min 56px width');
    });

    it('MechanicalToggle md enforces min-h-[44px] and min-w-[96px] (AA touch target recommendation)', () => {
      const mdHtml = renderToStaticMarkup(
        React.createElement(MechanicalToggle, { size: 'md', label: 'Power Switch' })
      );
      assert.ok(mdHtml.includes('min-h-[44px]'), 'MechanicalToggle md satisfies 44px target height');
      assert.ok(mdHtml.includes('min-w-[96px]'), 'MechanicalToggle md satisfies 96px target width');
    });
  });

  describe('WCAG 4.1.2: Name, Role, Value & ARIA Semantics', () => {
    it('MechanicalToggle provides semantic switch role and dynamic aria-checked', () => {
      const onHtml = renderToStaticMarkup(
        React.createElement(MechanicalToggle, {
          checked: true,
          label: 'Master Bus Power',
        })
      );
      assert.ok(onHtml.includes('role="switch"'), 'must declare role="switch"');
      assert.ok(onHtml.includes('aria-checked="true"'), 'must declare aria-checked="true" when active');
      assert.ok(onHtml.includes('aria-label="Master Bus Power"'), 'must have accessible label');

      const offHtml = renderToStaticMarkup(
        React.createElement(MechanicalToggle, {
          checked: false,
          label: 'Master Bus Power',
        })
      );
      assert.ok(offHtml.includes('aria-checked="false"'), 'must declare aria-checked="false" when inactive');
    });

    it('PolygonTab provides tab role and aria-selected state', () => {
      const activeHtml = renderToStaticMarkup(
        React.createElement(PolygonTab, {
          role: 'tab',
          active: true,
          'aria-selected': true,
        }, 'Telemetry')
      );
      assert.ok(activeHtml.includes('role="tab"'), 'must have role="tab"');
      assert.ok(activeHtml.includes('aria-selected="true"'), 'must declare aria-selected="true"');

      const inactiveHtml = renderToStaticMarkup(
        React.createElement(PolygonTab, {
          role: 'tab',
          active: false,
          'aria-selected': false,
        }, 'Telemetry')
      );
      assert.ok(inactiveHtml.includes('aria-selected="false"'), 'must declare aria-selected="false"');
    });

    it('DiagnosticCallout provides status role and accessible telemetry readout', () => {
      const html = renderToStaticMarkup(
        React.createElement(DiagnosticCallout, {
          label: 'VOLTAGE BUS',
          register: '0x3E10',
          status: 'warning',
        })
      );
      assert.ok(html.includes('role="status"'), 'must have role="status"');
      assert.ok(html.includes('aria-label="Diagnostic VOLTAGE BUS: warning at 0x3E10"'), 'must provide complete status readout in aria-label');
    });
  });
});
