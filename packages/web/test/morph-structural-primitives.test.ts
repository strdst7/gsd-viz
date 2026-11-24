import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ChamferCard,
  computeChamferPolygon,
  PolygonTab,
  computeTabPolygon,
} from '../src/components/ui/morph/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Morphological Structural Primitives (REQ-PRIM-01, REQ-PRIM-02)', () => {
  it('CSS validation: index.css contains morph utility classes', () => {
    const cssPath = path.resolve(__dirname, '../src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('.morph-card-carrier'), 'must define .morph-card-carrier');
    assert.ok(css.includes('.morph-card-inner'), 'must define .morph-card-inner');
    assert.ok(css.includes('.stripe-hazard'), 'must define .stripe-hazard');
    assert.ok(css.includes('.morph-focus-ring'), 'must define .morph-focus-ring');
  });

  describe('ChamferCard (REQ-PRIM-02)', () => {
    it('computes accurate polygon for bottom-right, top-right, and both chamfers', () => {
      const br = computeChamferPolygon('bottom-right', 10);
      assert.equal(br, 'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)');

      const tr = computeChamferPolygon('top-right', 12);
      assert.equal(tr, 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)');

      const both = computeChamferPolygon('both', 8);
      assert.ok(both?.includes('100% calc(100% - 8px)'));

      assert.equal(computeChamferPolygon('none', 10), null);
    });

    it('renders single-layer container in standard geometry', () => {
      const html = renderToStaticMarkup(
        React.createElement(ChamferCard, { geometry: 'standard' }, 'Content')
      );
      assert.ok(!html.includes('morph-card-inner'), 'must not render nested inner wrapper in standard geometry');
      assert.ok(html.includes('rounded-lg'));
      assert.ok(html.includes('Content'));
    });

    it('renders twin-layer nested border stack in chamfered geometry', () => {
      const html = renderToStaticMarkup(
        React.createElement(ChamferCard, { geometry: 'chamfered', corner: 'bottom-right' }, 'Clipped Content')
      );
      assert.ok(html.includes('morph-card-carrier'), 'must render outer carrier');
      assert.ok(html.includes('morph-card-inner'), 'must render inner container');
      assert.ok(html.includes('clip-path:polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)'));
      assert.ok(html.includes('Clipped Content'));
    });

    it('applies hazard stripes and polymorphic HTML elements', () => {
      const html = renderToStaticMarkup(
        React.createElement(ChamferCard, { as: 'article', geometry: 'chamfered', hazard: true }, 'Hazard Zone')
      );
      assert.ok(html.startsWith('<article'), 'must render <article> tag');
      assert.ok(html.includes('stripe-hazard'));
    });
  });

  describe('PolygonTab (REQ-PRIM-01)', () => {
    it('computes accurate polygon for asymmetric tab cut', () => {
      const tr = computeTabPolygon('top-right', 8);
      assert.equal(tr, 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)');

      const br = computeTabPolygon('bottom-right', 8);
      assert.equal(br, 'polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%)');
    });

    it('renders accessible tab button with role and aria-selected', () => {
      const activeHtml = renderToStaticMarkup(
        React.createElement(PolygonTab, { active: true, badge: 'AG', pip: true }, 'Overview')
      );
      assert.ok(activeHtml.includes('role="tab"'));
      assert.ok(activeHtml.includes('aria-selected="true"'));
      assert.ok(activeHtml.includes('h-8 min-h-[32px] max-h-8'), 'must enforce invariant h-8 envelope');
      assert.ok(activeHtml.includes('[AG]'), 'must render status notch');
      assert.ok(activeHtml.includes('morph-focus-ring'), 'must attach accessible focus hook');

      const inactiveHtml = renderToStaticMarkup(
        React.createElement(PolygonTab, { active: false }, 'Grid')
      );
      assert.ok(inactiveHtml.includes('aria-selected="false"'));
    });

    it('applies polygon clipping in chamfered geometry', () => {
      const html = renderToStaticMarkup(
        React.createElement(PolygonTab, { geometry: 'chamfered', cutCorner: 'top-right', cutSize: 8 }, 'Tab')
      );
      assert.ok(html.includes('clip-path:polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)'));
    });
  });
});
