import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, isValidTheme } from '../src/components/theme/theme-types.ts';
import { useProjectStore, getInitialTheme, applyThemeToDOM } from '../src/store/project-store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Theme Engine & Persistence System', () => {
  beforeEach(() => {
    // Reset store active theme
    useProjectStore.setState({ activeTheme: 'obsidian' });
  });

  it('defines registered bespoke aesthetic themes with required metadata (including dual-mode wipeout and blueprint_cad)', () => {
    assert.ok(THEMES.length >= 7, 'Must define at least 7 themes');
    const themeIds = THEMES.map((t) => t.id);
    assert.ok(themeIds.includes('cyberpunk'));
    assert.ok(themeIds.includes('blueprint'));
    assert.ok(themeIds.includes('blueprint_cad'));
    assert.ok(themeIds.includes('obsidian'));
    assert.ok(themeIds.includes('paper'));
    assert.ok(themeIds.includes('terminal'));
    assert.ok(themeIds.includes('wipeout_light'));
    assert.ok(themeIds.includes('wipeout_dark'));

    for (const theme of THEMES) {
      assert.ok(theme.id, 'Theme must have an id');
      assert.ok(theme.name, 'Theme must have a name');
      assert.ok(theme.description, 'Theme must have a description');
      assert.ok(theme.previewColor.startsWith('#'), 'Preview color must be hex');
      assert.ok(theme.accentColor.startsWith('#'), 'Accent color must be hex');
      assert.equal(typeof theme.isDark, 'boolean');
    }

    // Verify wipeout_light specific definition
    const wipeoutLight = THEMES.find((t) => t.id === 'wipeout_light');
    assert.ok(wipeoutLight, 'Wipeout Light theme must exist');
    assert.equal(wipeoutLight.geometry, 'chamfered');
    assert.equal(wipeoutLight.accentColor, '#ff001e');
    assert.equal(wipeoutLight.isDark, false);
    assert.equal(wipeoutLight.fontHeadline, 'Barlow Condensed');
    assert.equal(wipeoutLight.fontBody, 'Rajdhani');
    assert.equal(wipeoutLight.fontMono, 'Share Tech Mono');

    // Verify wipeout_dark specific definition
    const wipeoutDark = THEMES.find((t) => t.id === 'wipeout_dark');
    assert.ok(wipeoutDark, 'Wipeout Dark theme must exist');
    assert.equal(wipeoutDark.geometry, 'chamfered');
    assert.equal(wipeoutDark.accentColor, '#ff001e');
    assert.equal(wipeoutDark.isDark, true);
    assert.equal(wipeoutDark.fontHeadline, 'Barlow Condensed');
    assert.equal(wipeoutDark.fontBody, 'Rajdhani');
    assert.equal(wipeoutDark.fontMono, 'Share Tech Mono');
  });

  it('validates theme identifiers strictly (T-05-01 mitigation)', () => {
    assert.equal(isValidTheme('cyberpunk'), true);
    assert.equal(isValidTheme('blueprint'), true);
    assert.equal(isValidTheme('obsidian'), true);
    assert.equal(isValidTheme('paper'), true);
    assert.equal(isValidTheme('terminal'), true);
    assert.equal(isValidTheme('wipeout'), true);
    assert.equal(isValidTheme('wipeout_light'), true);
    assert.equal(isValidTheme('wipeout_dark'), true);

    // Invalid or tampered strings should be rejected
    assert.equal(isValidTheme(''), false);
    assert.equal(isValidTheme('hacker'), false);
    assert.equal(isValidTheme('unknown'), false);
    assert.equal(isValidTheme(null), false);
    assert.equal(isValidTheme(undefined), false);
    assert.equal(isValidTheme(123), false);
    assert.equal(isValidTheme({ theme: 'cyberpunk' }), false);
  });

  it('updates store state and active theme on setTheme', () => {
    const store = useProjectStore.getState();
    assert.equal(store.activeTheme, 'obsidian');

    store.setTheme('cyberpunk');
    assert.equal(useProjectStore.getState().activeTheme, 'cyberpunk');

    store.setTheme('blueprint');
    assert.equal(useProjectStore.getState().activeTheme, 'blueprint');

    store.setTheme('paper');
    assert.equal(useProjectStore.getState().activeTheme, 'paper');

    store.setTheme('terminal');
    assert.equal(useProjectStore.getState().activeTheme, 'terminal');

    store.setTheme('wipeout');
    assert.equal(useProjectStore.getState().activeTheme, 'wipeout');
  });

  it('discards invalid theme input and preserves current theme', () => {
    const store = useProjectStore.getState();
    store.setTheme('obsidian');

    // Attempting invalid theme
    // @ts-expect-error Testing runtime tampering protection
    store.setTheme('malicious-theme');
    assert.equal(useProjectStore.getState().activeTheme, 'obsidian');
  });

  it('getInitialTheme falls back gracefully in non-browser environments', () => {
    const initial = getInitialTheme();
    assert.ok(isValidTheme(initial));
  });

  it('applyThemeToDOM executes safely without throwing', () => {
    assert.doesNotThrow(() => {
      applyThemeToDOM('blueprint');
      applyThemeToDOM('wipeout');
    });
  });

  it('verifies baseline geometric CSS tokens and Wipeout rules in index.css (THM-01, THM-02)', () => {
    const cssPath = path.resolve(__dirname, '../src/index.css');
    assert.ok(fs.existsSync(cssPath), 'index.css must exist');
    const cssContent = fs.readFileSync(cssPath, 'utf-8');

    // Baseline structural geometric tokens in :root
    assert.ok(cssContent.includes('--theme-clip-cut: none;'), ':root must define default --theme-clip-cut');
    assert.ok(cssContent.includes('--theme-corner-radius: 0.5rem;'), ':root must define default --theme-corner-radius');
    assert.ok(cssContent.includes('--theme-bracket-display: none;'), ':root must define default --theme-bracket-display');

    // 5 shared structural HUD utility classes
    assert.ok(cssContent.includes('.hud-box'), 'index.css must define .hud-box');
    assert.ok(cssContent.includes('.hud-brackets'), 'index.css must define .hud-brackets');
    assert.ok(cssContent.includes('.tech-border-corners'), 'index.css must define .tech-border-corners');
    assert.ok(cssContent.includes('.tech-grid-bg'), 'index.css must define .tech-grid-bg');
    assert.ok(cssContent.includes('.dot-matrix'), 'index.css must define .dot-matrix');

    // [data-theme="wipeout"] rule block overrides
    assert.ok(cssContent.includes('[data-theme="wipeout"]'), 'index.css must define [data-theme="wipeout"]');
    assert.ok(cssContent.includes('--theme-clip-cut: polygon('), 'wipeout must define polygon clip path');
    assert.ok(cssContent.includes('--theme-bracket-display: block;'), 'wipeout must enable brackets');
    assert.ok(cssContent.includes('--accent-primary: #ff001e;'), 'wipeout must specify #ff001e accent');
    assert.ok(cssContent.includes("'Barlow Condensed'"), 'wipeout must specify Barlow Condensed');
    assert.ok(cssContent.includes("'Rajdhani'"), 'wipeout must specify Rajdhani');
    assert.ok(cssContent.includes("'Share Tech Mono'"), 'wipeout must specify Share Tech Mono');
  });

  it('verifies Google Fonts preconnect and link in index.html (THM-03)', () => {
    const htmlPath = path.resolve(__dirname, '../index.html');
    assert.ok(fs.existsSync(htmlPath), 'index.html must exist');
    const htmlContent = fs.readFileSync(htmlPath, 'utf-8');

    assert.ok(htmlContent.includes('fonts.googleapis.com'), 'index.html must link to fonts.googleapis.com');
    assert.ok(htmlContent.includes('fonts.gstatic.com'), 'index.html must preconnect to fonts.gstatic.com');
    assert.ok(htmlContent.includes('family=Barlow+Condensed'), 'index.html must load Barlow Condensed');
    assert.ok(htmlContent.includes('family=Rajdhani'), 'index.html must load Rajdhani');
    assert.ok(htmlContent.includes('family=Share+Tech+Mono'), 'index.html must load Share Tech Mono');
  });
});
