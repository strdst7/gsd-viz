import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { ThemeSelector } from '../src/components/theme/ThemeSelector.tsx';
import { THEMES, type AppTheme } from '../src/components/theme/theme-types.ts';
import { useProjectStore, applyThemeToDOM } from '../src/store/project-store.ts';

describe('ThemeSelector Component & Header Dropdown Visibility (F-01)', () => {
  beforeEach(() => {
    useProjectStore.setState({ activeTheme: 'obsidian' });
  });

  it('renders standard trigger button with palette icon and active theme name', () => {
    const html = renderToStaticMarkup(
      React.createElement(ThemeSelector, { variant: 'standard' })
    );

    assert.ok(html.includes('aria-haspopup="listbox"'), 'Trigger button must indicate listbox popup');
    assert.ok(html.includes('aria-label="Select theme"'), 'Trigger button must have accessible label');
    assert.ok(html.includes('Obsidian'), 'Trigger button must display active theme name');
    assert.ok(html.includes('title="Current Theme: Obsidian Dark"'), 'Trigger button must have informative title');
  });

  it('renders wipeout telemetry variant with tech mono styling and uppercase theme label', () => {
    useProjectStore.setState({ activeTheme: 'wipeout_light' });
    const html = renderToStaticMarkup(
      React.createElement(ThemeSelector, { variant: 'wipeout', activeTheme: 'wipeout_light' })
    );

    assert.ok(html.includes('THEME:'), 'Wipeout trigger button must display THEME: prefix');
    assert.ok(html.includes('WIPEOUT LIGHT'), 'Wipeout trigger button must display uppercase name');
    assert.ok(html.includes('font-mono-tech'), 'Wipeout trigger button must use font-mono-tech');
  });

  it('allows selecting each registered theme and synchronizes DOM attributes', () => {
    const store = useProjectStore.getState();

    // Verify all registered themes can be set
    for (const theme of THEMES) {
      store.setTheme(theme.id as AppTheme);
      const state = useProjectStore.getState();
      assert.equal(state.activeTheme, theme.id, `Store activeTheme must update to ${theme.id}`);

      // Verify DOM sync
      if (typeof document !== 'undefined') {
        applyThemeToDOM(theme.id as AppTheme);
        assert.equal(document.documentElement.getAttribute('data-theme'), theme.id);
        assert.equal(document.documentElement.getAttribute('data-geometry'), theme.geometry);
      }
    }
  });

  it('regression guard (F-01): Header root element does not contain overflow-hidden so ThemeSelector dropdown is not clipped', () => {
    const headerPath = path.resolve(process.cwd(), 'src/components/layout/Header.tsx');
    const headerCode = fs.readFileSync(headerPath, 'utf8');

    // The root <header> tag must have height bounds (h-14, min-h-[3.5rem], max-h-14)
    assert.ok(headerCode.includes('h-14'), 'Header must retain h-14 spatial envelope');
    assert.ok(headerCode.includes('min-h-[3.5rem]'), 'Header must retain min-h-[3.5rem]');
    assert.ok(headerCode.includes('max-h-14'), 'Header must retain max-h-14');

    // The root <header> element must NOT have overflow-hidden (which clips dropdown popovers to 56px)
    const headerTagMatch = headerCode.match(/<header[^>]+className="([^"]+)"/);
    assert.ok(headerTagMatch, 'Must find <header> tag with className');
    const headerClasses = headerTagMatch[1];

    assert.ok(
      !headerClasses.includes('overflow-hidden'),
      'Header root className must not have overflow-hidden, otherwise ThemeSelector dropdown is clipped to 56px and invisible'
    );
  });
});
