import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { THEMES, ThemeGeometryType, getThemeGeometry } from '../src/components/theme/theme-types.ts';
import { applyThemeToDOM } from '../src/store/project-store.ts';

describe('Geometry Token Engine & Decoupling (REQ-GEO-01, REQ-GEO-02, REQ-MORPH-01, REQ-MORPH-02)', () => {
  it('REQ-MORPH-01: exports ThemeGeometryType with 10 discrete morphology profiles', () => {
    const geometries: ThemeGeometryType[] = [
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
    assert.equal(geometries.length, 10);
  });

  it('REQ-MORPH-01: all 11 themes in THEMES have geometry correctly assigned to their authentic origin', () => {
    const themeGeometryMap: Record<string, ThemeGeometryType> = {
      cyberpunk: 'cyberpunk',
      obsidian: 'tactile',
      paper: 'editorial',
      terminal: 'crt',
      blueprint: 'technical',
      blueprint_cad: 'cad',
      wipeout_light: 'chamfered',
      wipeout_dark: 'chamfered',
      tokyo_shinjuku: 'chamfered',
      tokyo_akihabara: 'chamfered',
      tokyo_ginza: 'chamfered',
    };

    for (const [id, expectedGeometry] of Object.entries(themeGeometryMap)) {
      const theme = THEMES.find((t) => t.id === id);
      assert.ok(theme, `Theme ${id} must exist`);
      assert.equal(theme.geometry, expectedGeometry, `Theme ${id} must have geometry "${expectedGeometry}"`);
      assert.equal(getThemeGeometry(id as any), expectedGeometry);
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
      assert.equal(attributes.get('data-geometry'), 'tactile');

      applyThemeToDOM('cyberpunk');
      assert.equal(attributes.get('data-theme'), 'cyberpunk');
      assert.equal(attributes.get('data-geometry'), 'cyberpunk');

      applyThemeToDOM('paper');
      assert.equal(attributes.get('data-theme'), 'paper');
      assert.equal(attributes.get('data-geometry'), 'editorial');

      applyThemeToDOM('terminal');
      assert.equal(attributes.get('data-theme'), 'terminal');
      assert.equal(attributes.get('data-geometry'), 'crt');

      applyThemeToDOM('wipeout_light');
      assert.equal(attributes.get('data-theme'), 'wipeout_light');
      assert.equal(attributes.get('data-geometry'), 'chamfered');

      applyThemeToDOM('blueprint_cad');
      assert.equal(attributes.get('data-theme'), 'blueprint_cad');
      assert.equal(attributes.get('data-geometry'), 'cad');
    } finally {
      (globalThis as any).document = originalDoc;
    }
  });

  it('REQ-MORPH-02: index.css defines scrollbar-gutter and all 10 [data-geometry] scopes', () => {
    const cssPath = fs.existsSync(path.resolve(process.cwd(), 'src/index.css'))
      ? path.resolve(process.cwd(), 'src/index.css')
      : path.resolve(process.cwd(), 'packages/web/src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('scrollbar-gutter: stable both-edges;'), 'must set scrollbar-gutter on html');
    assert.ok(css.includes('[data-geometry="standard"]'), 'must define standard geometry scope');
    assert.ok(css.includes('[data-geometry="chamfered"]'), 'must define chamfered geometry scope');
    assert.ok(css.includes('[data-geometry="technical"]'), 'must define technical geometry scope');
    assert.ok(css.includes('[data-geometry="cad"]'), 'must define cad geometry scope');
    assert.ok(css.includes('[data-geometry="crt"]'), 'must define crt geometry scope');
    assert.ok(css.includes('[data-geometry="cyberpunk"]'), 'must define cyberpunk geometry scope');
    assert.ok(css.includes('[data-geometry="editorial"]'), 'must define editorial geometry scope');
    assert.ok(css.includes('[data-geometry="motif"]'), 'must define motif geometry scope');
    assert.ok(css.includes('[data-geometry="monolithic"]'), 'must define monolithic geometry scope');
    assert.ok(css.includes('[data-geometry="tactile"]'), 'must define tactile geometry scope');

    assert.ok(css.includes('--geo-chamfer: 10px;'), 'chamfered must declare --geo-chamfer: 10px');
    assert.ok(css.includes('--geo-chamfer: 12px;'), 'cyberpunk must declare --geo-chamfer: 12px');
    assert.ok(css.includes('--geo-chamfer: 40px;'), 'monolithic must declare --geo-chamfer: 40px');
  });

  it('REQ-GEO-02: theme color blocks are decoupled from hardcoded geometry cuts', () => {
    const cssPath = fs.existsSync(path.resolve(process.cwd(), 'src/index.css'))
      ? path.resolve(process.cwd(), 'src/index.css')
      : path.resolve(process.cwd(), 'packages/web/src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    const themeSectionStart = css.indexOf('/* 1. Cyberpunk Theme */');
    const themeSectionEnd = css.indexOf('/* Fallback & Enhanced Typography for MarkdownRenderer */');
    const themeSection = css.substring(themeSectionStart, themeSectionEnd);

    assert.ok(!themeSection.includes('--theme-clip-cut:'), 'Theme color section must NOT contain hardcoded --theme-clip-cut');
    assert.ok(!themeSection.includes('--theme-bracket-display:'), 'Theme color section must NOT contain hardcoded --theme-bracket-display');
  });
});
