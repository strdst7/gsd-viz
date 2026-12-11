import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  THEMES,
  VALID_THEMES,
  isValidTheme,
  getThemeGeometry,
  THEME_CATEGORIES,
  type AppTheme,
  type ThemeGeometryType,
} from '../src/components/theme/theme-types.ts';

describe('Fleet Expansion Themes & Taxonomy (REQ-THEME-01..06)', () => {
  it('THEMES catalog contains exactly 17 themes', () => {
    assert.equal(THEMES.length, 17, 'Catalog must contain 17 themes');
  });

  it('VALID_THEMES contains all 17 unique theme IDs plus legacy wipeout alias', () => {
    assert.equal(VALID_THEMES.size, 18);
    assert.ok(VALID_THEMES.has('wipeout'), 'Must include legacy wipeout alias');
    for (const theme of THEMES) {
      assert.ok(VALID_THEMES.has(theme.id), `VALID_THEMES must include ${theme.id}`);
      assert.ok(isValidTheme(theme.id), `isValidTheme("${theme.id}") must be true`);
    }
  });

  it('all 17 themes define complete non-empty typography contracts', () => {
    for (const theme of THEMES) {
      assert.ok(theme.fontHeadline && theme.fontHeadline.length > 0, `${theme.id} must define fontHeadline`);
      assert.ok(theme.fontBody && theme.fontBody.length > 0, `${theme.id} must define fontBody`);
      assert.ok(theme.fontMono && theme.fontMono.length > 0, `${theme.id} must define fontMono`);
    }
  });

  it('REQ-THEME-01..06: new themes are mapped to their authentic geometries', () => {
    const expectedGeometries: Record<string, ThemeGeometryType> = {
      imperial_bridge: 'monolithic',
      sgi_irix: 'motif',
      dieter_rams: 'tactile',
      scada_defense: 'technical',
      analog_audio: 'tactile',
      plc_factory: 'tactile',
    };

    for (const [id, expectedGeo] of Object.entries(expectedGeometries)) {
      const theme = THEMES.find((t) => t.id === id);
      assert.ok(theme, `Theme ${id} must exist in THEMES`);
      assert.equal(theme.geometry, expectedGeo, `Theme ${id} geometry must be ${expectedGeo}`);
      assert.equal(getThemeGeometry(id as AppTheme), expectedGeo);
    }
  });

  it('THEME_CATEGORIES categorizes all 17 themes into 4 cohesive lineages without duplicates', () => {
    assert.equal(THEME_CATEGORIES.length, 4);
    const seenThemes = new Set<string>();

    for (const cat of THEME_CATEGORIES) {
      assert.ok(cat.id && cat.label, 'Category must have id and label');
      assert.ok(cat.themeIds.length > 0, 'Category must contain themes');
      for (const tid of cat.themeIds) {
        assert.ok(!seenThemes.has(tid), `Theme ${tid} should not appear in multiple categories`);
        seenThemes.add(tid);
        assert.ok(VALID_THEMES.has(tid), `Theme ${tid} must be a valid theme ID`);
      }
    }

    assert.equal(seenThemes.size, 17, 'All 17 themes must be categorized');
  });

  it('index.html contains preconnect and google fonts link for the 6 new theme font families', () => {
    const possiblePaths = [
      path.resolve(process.cwd(), 'index.html'),
      path.resolve(process.cwd(), 'packages/web/index.html'),
    ];
    const htmlPath = possiblePaths.find((p) => fs.existsSync(p));
    assert.ok(htmlPath, 'index.html must exist');

    const htmlContent = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(htmlContent.includes('Orbitron'), 'Must include Orbitron font');
    assert.ok(htmlContent.includes('IBM+Plex+Sans'), 'Must include IBM Plex Sans font');
    assert.ok(htmlContent.includes('Chakra+Petch'), 'Must include Chakra Petch font');
    assert.ok(htmlContent.includes('Playfair+Display'), 'Must include Playfair Display font');
    assert.ok(htmlContent.includes('Teko'), 'Must include Teko font');
    assert.ok(htmlContent.includes('Noto+Sans+JP'), 'Must include Noto Sans JP font');
  });
});
