import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, isValidTheme, type AppTheme } from '../src/components/theme/theme-types.ts';
import { useProjectStore, getInitialTheme, applyThemeToDOM } from '../src/store/project-store.ts';

describe('Theme Engine & Persistence System', () => {
  beforeEach(() => {
    // Reset store active theme
    useProjectStore.setState({ activeTheme: 'obsidian' });
  });

  it('defines 5 bespoke aesthetic themes with required metadata', () => {
    assert.equal(THEMES.length, 5);
    const themeIds = THEMES.map((t) => t.id);
    assert.deepEqual(themeIds, ['cyberpunk', 'blueprint', 'obsidian', 'paper', 'terminal']);

    for (const theme of THEMES) {
      assert.ok(theme.id, 'Theme must have an id');
      assert.ok(theme.name, 'Theme must have a name');
      assert.ok(theme.description, 'Theme must have a description');
      assert.ok(theme.previewColor.startsWith('#'), 'Preview color must be hex');
      assert.ok(theme.accentColor.startsWith('#'), 'Accent color must be hex');
      assert.equal(typeof theme.isDark, 'boolean');
    }
  });

  it('validates theme identifiers strictly (T-05-01 mitigation)', () => {
    assert.equal(isValidTheme('cyberpunk'), true);
    assert.equal(isValidTheme('blueprint'), true);
    assert.equal(isValidTheme('obsidian'), true);
    assert.equal(isValidTheme('paper'), true);
    assert.equal(isValidTheme('terminal'), true);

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
    });
  });
});
