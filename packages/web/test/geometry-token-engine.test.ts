import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { THEMES, ThemeGeometryType, getThemeGeometry } from '../src/components/theme/theme-types.ts';
import { applyThemeToDOM } from '../src/store/project-store.ts';

describe('Geometry Token Engine & Decoupling (REQ-GEO-01, REQ-GEO-02)', () => {
  it('REQ-GEO-01: exports ThemeGeometryType with 4 canonical geometry profiles', () => {
    const geometries: ThemeGeometryType[] = ['standard', 'chamfered', 'technical', 'cad'];
    assert.equal(geometries.length, 4);
  });

  it('REQ-GEO-01: all 11 themes in THEMES have geometry correctly assigned', () => {
    const standardThemes = ['cyberpunk', 'obsidian', 'paper'];
    const chamferedThemes = ['wipeout_light', 'wipeout_dark', 'tokyo_shinjuku', 'tokyo_akihabara', 'tokyo_ginza'];
    const technicalThemes = ['terminal', 'blueprint'];
    const cadThemes = ['blueprint_cad'];

    for (const id of standardThemes) {
      const theme = THEMES.find((t) => t.id === id);
      assert.ok(theme, `Theme ${id} must exist`);
      assert.equal(theme.geometry, 'standard', `Theme ${id} must have geometry "standard"`);
      assert.equal(getThemeGeometry(id as any), 'standard');
    }

    for (const id of chamferedThemes) {
      const theme = THEMES.find((t) => t.id === id);
      assert.ok(theme, `Theme ${id} must exist`);
      assert.equal(theme.geometry, 'chamfered', `Theme ${id} must have geometry "chamfered"`);
      assert.equal(getThemeGeometry(id as any), 'chamfered');
    }

    for (const id of technicalThemes) {
      const theme = THEMES.find((t) => t.id === id);
      assert.ok(theme, `Theme ${id} must exist`);
      assert.equal(theme.geometry, 'technical', `Theme ${id} must have geometry "technical"`);
      assert.equal(getThemeGeometry(id as any), 'technical');
    }

    for (const id of cadThemes) {
      const theme = THEMES.find((t) => t.id === id);
      assert.ok(theme, `Theme ${id} must exist`);
      assert.equal(theme.geometry, 'cad', `Theme ${id} must have geometry "cad"`);
      assert.equal(getThemeGeometry(id as any), 'cad');
    }
  });

  it('REQ-GEO-01: applyThemeToDOM sets both data-theme and data-geometry on document.documentElement', () => {
    // Mock global document if not present
    const originalDoc = (globalThis as any).document;
    const attributes = new Map<string, string>();
    (globalThis as any).document = {
      documentElement: {
        setAttribute: (key: string, val: string) => {
          attributes.set(key, val);
        },
        getAttribute: (key: string) => attributes.get(key),
      },
    };

    try {
      applyThemeToDOM('obsidian');
      assert.equal(attributes.get('data-theme'), 'obsidian');
      assert.equal(attributes.get('data-geometry'), 'standard');

      applyThemeToDOM('wipeout_light');
      assert.equal(attributes.get('data-theme'), 'wipeout_light');
      assert.equal(attributes.get('data-geometry'), 'chamfered');

      applyThemeToDOM('terminal');
      assert.equal(attributes.get('data-theme'), 'terminal');
      assert.equal(attributes.get('data-geometry'), 'technical');

      applyThemeToDOM('blueprint_cad');
      assert.equal(attributes.get('data-theme'), 'blueprint_cad');
      assert.equal(attributes.get('data-geometry'), 'cad');
    } finally {
      (globalThis as any).document = originalDoc;
    }
  });

  it('REQ-GEO-02 & REQ-GEO-03: index.css defines scrollbar-gutter and all 4 [data-geometry] scopes', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('scrollbar-gutter: stable both-edges;'), 'must set scrollbar-gutter on html');
    assert.ok(css.includes('[data-geometry="standard"]'), 'must define standard geometry scope');
    assert.ok(css.includes('[data-geometry="chamfered"]'), 'must define chamfered geometry scope');
    assert.ok(css.includes('[data-geometry="technical"]'), 'must define technical geometry scope');
    assert.ok(css.includes('[data-geometry="cad"]'), 'must define cad geometry scope');

    assert.ok(css.includes('--geo-chamfer: 10px;'), 'chamfered must declare --geo-chamfer: 10px');
    assert.ok(css.includes('--theme-bracket-display: block;'), 'technical/cad must declare --theme-bracket-display: block');
  });

  it('REQ-GEO-02: theme color blocks are decoupled from hardcoded geometry cuts', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    const themeSectionStart = css.indexOf('/* 1. Cyberpunk Theme */');
    const themeSectionEnd = css.indexOf('/* Fallback & Enhanced Typography for MarkdownRenderer */');
    const themeSection = css.substring(themeSectionStart, themeSectionEnd);

    assert.ok(!themeSection.includes('--theme-clip-cut:'), 'Theme color section must NOT contain hardcoded --theme-clip-cut');
    assert.ok(!themeSection.includes('--theme-bracket-display:'), 'Theme color section must NOT contain hardcoded --theme-bracket-display');
  });
});
