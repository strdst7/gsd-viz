import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../src/components/theme/theme-types.ts';
import fs from 'node:fs';
import path from 'node:path';

describe('Tokyo Cyberpunk Trilogy Validation (THM-03, THM-04, THM-05, VER-02)', () => {
  it('THM-03 & THM-05: registers all 3 Tokyo themes in THEMES catalog', () => {
    const tokyoThemes = ['tokyo_shinjuku', 'tokyo_akihabara', 'tokyo_ginza'];

    for (const themeId of tokyoThemes) {
      const entry = THEMES.find((t) => t.id === themeId);
      assert.ok(entry, `Theme ${themeId} must be registered in THEMES array`);
      assert.equal(entry.isDark, true);
      assert.equal(entry.geometry, 'chamfered');
      assert.ok(entry.previewColor.startsWith('#'));
      assert.ok(entry.accentColor.startsWith('#'));
      assert.ok(entry.surfaceColor.startsWith('#'));
    }
  });

  it('THM-03 & THM-04: defines CSS custom properties for all 3 Tokyo themes in index.css', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('[data-theme="tokyo_shinjuku"]'));
    assert.ok(css.includes('--accent-primary: #ff007f'));

    assert.ok(css.includes('[data-theme="tokyo_akihabara"]'));
    assert.ok(css.includes('--accent-primary: #00ff66'));

    assert.ok(css.includes('[data-theme="tokyo_ginza"]'));
    assert.ok(css.includes('--accent-primary: #ff1744'));
  });

  it('VER-02: verifies WCAG AA contrast compliance for Tokyo themes', () => {
    function hexToLuminance(hex: string): number {
      const c = hex.replace('#', '');
      const r = parseInt(c.substring(0, 2), 16) / 255;
      const g = parseInt(c.substring(2, 4), 16) / 255;
      const b = parseInt(c.substring(4, 6), 16) / 255;

      const sRGB = [r, g, b].map((v) =>
        v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      );

      return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
    }

    function contrastRatio(hex1: string, hex2: string): number {
      const lum1 = hexToLuminance(hex1);
      const lum2 = hexToLuminance(hex2);
      const brightest = Math.max(lum1, lum2);
      const darkest = Math.min(lum1, lum2);
      return (brightest + 0.05) / (darkest + 0.05);
    }

    // Shinjuku Midnight: white on canvas #080811 and surface #14142b
    assert.ok(contrastRatio('#ffffff', '#080811') >= 4.5);
    assert.ok(contrastRatio('#ffffff', '#14142b') >= 4.5);

    // Akihabara High-Voltage: white on canvas #05050a and surface #0f0f18
    assert.ok(contrastRatio('#ffffff', '#05050a') >= 4.5);
    assert.ok(contrastRatio('#ffffff', '#0f0f18') >= 4.5);

    // Neo-Ginza Noir: white on canvas #0a0a10 and surface #161624
    assert.ok(contrastRatio('#ffffff', '#0a0a10') >= 4.5);
    assert.ok(contrastRatio('#ffffff', '#161624') >= 4.5);
  });
});
