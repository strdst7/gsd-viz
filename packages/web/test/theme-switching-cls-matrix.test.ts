import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  THEMES,
  VALID_THEMES,
  getThemeGeometry,
  type AppTheme,
  type ThemeGeometryType,
} from '../src/components/theme/theme-types.ts';
import { applyThemeToDOM, useProjectStore } from '../src/store/project-store.ts';
import {
  PolygonTab,
  ChamferCard,
  HudFrame,
  computeChamferPolygon,
  computeTabPolygon,
} from '../src/components/ui/morph/index.ts';
import {
  VuMeter,
  AuditStampBadge,
  ChevronTicker,
  SpeakerGrille,
  RockerSwitch,
} from '../src/components/tactile/index.ts';
import { GeometryPreviewStation } from '../src/components/theme/GeometryPreviewStation.tsx';
import { ThemeSelector } from '../src/components/theme/ThemeSelector.tsx';

const ALL_GEOMETRIES: ThemeGeometryType[] = [
  'standard',
  'chamfered',
  'technical',
  'cad',
  'crt',
  'cyberpunk',
  'editorial',
  'motif',
  'monolithic',
  'tactile',
];

describe('Full 17-Theme & 10-Morphology CLS Stability & Runtime E2E Matrix (REQ-PREV-03)', () => {
  beforeEach(() => {
    useProjectStore.setState({ activeTheme: 'obsidian' });
  });

  it('cycles forward and backward across all 17 themes + legacy wipeout alias with exact DOM attribute cascade', () => {
    const originalDoc = (globalThis as any).document;
    const attributes = new Map<string, string>();
    (globalThis as any).document = {
      documentElement: {
        setAttribute: (key: string, val: string) => attributes.set(key, val),
        getAttribute: (key: string) => attributes.get(key),
      },
    };

    try {
      const sequence: AppTheme[] = [...THEMES.map((t) => t.id), 'wipeout'];
      assert.equal(sequence.length, VALID_THEMES.size, 'Cycle covers all 18 valid theme keys');

      for (const themeId of [...sequence, ...[...sequence].reverse()]) {
        useProjectStore.getState().setTheme(themeId);
        assert.equal(useProjectStore.getState().activeTheme, themeId);

        applyThemeToDOM(themeId);
        assert.equal(attributes.get('data-theme'), themeId);
        assert.equal(attributes.get('data-geometry'), getThemeGeometry(themeId));
      }
    } finally {
      (globalThis as any).document = originalDoc;
    }
  });

  it('renders PolygonTab, ChamferCard, and HudFrame deterministically across all 10 geometries with CLS invariance', () => {
    for (const geo of ALL_GEOMETRIES) {
      const tabHtml = renderToStaticMarkup(
        React.createElement(
          PolygonTab,
          { active: true, geometry: geo, badge: geo.toUpperCase() },
          'Phase Matrix'
        )
      );
      // Fixed 32px invariant tab envelope guarantees CLS = 0 across geometry switches
      assert.ok(
        tabHtml.includes('h-8 min-h-[32px] max-h-8'),
        `PolygonTab under ${geo} must enforce invariant h-8 min-h-[32px] max-h-8`
      );

      const tabPoly = computeTabPolygon('top-right', 8, geo);
      if (geo === 'chamfered' || geo === 'cyberpunk' || geo === 'monolithic') {
        assert.ok(tabPoly && tabPoly.startsWith('polygon('), `Tab polygon must resolve for ${geo}`);
      } else {
        assert.equal(tabPoly, null, `Non-clipped tab polygon for ${geo} must be null`);
      }

      const cardHtml = renderToStaticMarkup(
        React.createElement(
          ChamferCard,
          { geometry: geo, corner: 'bottom-right', cutSize: 12 },
          React.createElement('span', null, `Card:${geo}`)
        )
      );
      assert.ok(cardHtml.includes(`Card:${geo}`), `ChamferCard must render content under ${geo}`);

      if (geo === 'crt') {
        assert.ok(cardHtml.includes('repeating-linear-gradient'), 'CRT ChamferCard must inject scanlines');
      }
      if (geo === 'motif') {
        assert.ok(cardHtml.includes('#7899b8'), 'Motif ChamferCard must inject 3D bevel highlights');
      }
      const cardPoly = computeChamferPolygon('bottom-right', 12, geo);
      if (geo === 'chamfered' || geo === 'cyberpunk' || geo === 'monolithic') {
        assert.ok(cardPoly && cardPoly.startsWith('polygon('), `Card polygon must resolve for ${geo}`);
      }

      const hudHtml = renderToStaticMarkup(
        React.createElement(
          HudFrame,
          { variant: 'corner-brackets', label: `HUD-${geo}` },
          React.createElement('span', null, 'OK')
        )
      );
      assert.ok(hudHtml.includes(`HUD-${geo}`), `HudFrame must render cleanly for ${geo}`);
    }
  });

  it('cycles all 17 themes cleanly through GeometryPreviewStation, ThemeSelector, and tactile controls without exceptions', () => {
    for (const theme of THEMES) {
      useProjectStore.getState().setTheme(theme.id);

      const stationHtml = renderToStaticMarkup(
        React.createElement(GeometryPreviewStation, { isOpen: true, onClose: () => {} })
      );
      assert.ok(
        stationHtml.includes(`data-theme="${theme.id}"`),
        `GeometryPreviewStation must scope data-theme="${theme.id}"`
      );
      assert.ok(
        stationHtml.includes(`data-geometry="${theme.geometry}"`),
        `GeometryPreviewStation must scope data-geometry="${theme.geometry}"`
      );

      const selectorHtml = renderToStaticMarkup(
        React.createElement(ThemeSelector, { activeTheme: theme.id })
      );
      assert.ok(selectorHtml.includes(theme.name), `ThemeSelector must display ${theme.name}`);

      // Verify tactile controls render cleanly alongside every active theme
      const tactileHtml = renderToStaticMarkup(
        React.createElement(
          'div',
          { 'data-theme': theme.id, 'data-geometry': theme.geometry },
          React.createElement(VuMeter, { value: 65 }),
          React.createElement(AuditStampBadge, { variant: 'PASSED' }),
          React.createElement(ChevronTicker, { count: 6, activeCount: 3 }),
          React.createElement(SpeakerGrille, { rows: 2, cols: 4 }),
          React.createElement(RockerSwitch, { checked: true, onChange: () => {}, label: 'PWR' })
        )
      );
      assert.ok(tactileHtml.includes('role="meter"'), `VuMeter renders under ${theme.id}`);
      assert.ok(tactileHtml.includes('role="switch"'), `RockerSwitch renders under ${theme.id}`);
    }
  });
});
