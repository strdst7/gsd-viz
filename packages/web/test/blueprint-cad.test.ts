import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../src/components/theme/theme-types.ts';
import fs from 'node:fs';
import path from 'node:path';

describe('Blueprint CAD Theme Validation (THM-01, THM-02, THM-05, VER-02)', () => {
  it('THM-01 & THM-05: registers blueprint_cad in THEMES catalog with authentic definitions', () => {
    const cadTheme = THEMES.find((t) => t.id === 'blueprint_cad');
    assert.ok(cadTheme, 'blueprint_cad must be registered in THEMES array');
    assert.equal(cadTheme.name, 'Architectural Blueprint CAD');
    assert.equal(cadTheme.previewColor, '#081220');
    assert.equal(cadTheme.accentColor, '#64ffda');
    assert.equal(cadTheme.surfaceColor, '#0d223a');
    assert.equal(cadTheme.isDark, true);
    assert.equal(cadTheme.geometry, 'technical');
  });

  it('THM-01 & THM-02: defines [data-theme="blueprint_cad"] CSS custom properties and 24px grid in index.css', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    assert.ok(css.includes('[data-theme="blueprint_cad"]'), 'index.css must contain [data-theme="blueprint_cad"] selector');
    assert.ok(css.includes('--bg-canvas: #081220'), 'must set --bg-canvas to #081220');
    assert.ok(css.includes('--bg-surface: #0d223a'), 'must set --bg-surface to #0d223a');
    assert.ok(css.includes('--accent-primary: #64ffda'), 'must set --accent-primary to #64ffda');
    assert.ok(css.includes('--border-subtle: #1e4570'), 'must set --border-subtle to #1e4570');
    assert.ok(css.includes('24px 24px'), 'must configure 24px drafting grid pattern');
  });

  it('VER-02: verifies WCAG AA contrast compliance for blueprint_cad palette', () => {
    // Helper to calculate relative luminance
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

    const canvas = '#081220';
    const surface = '#0d223a';
    const textPrimary = '#f8fafc';
    const textMuted = '#94a3b8';
    const accent = '#64ffda';

    // Body text on canvas (> 7:1 exceeds AAA)
    const bodyOnCanvas = contrastRatio(textPrimary, canvas);
    assert.ok(bodyOnCanvas >= 4.5, `body text on canvas contrast ${bodyOnCanvas} must be >= 4.5:1`);

    // Body text on surface (> 7:1)
    const bodyOnSurface = contrastRatio(textPrimary, surface);
    assert.ok(bodyOnSurface >= 4.5, `body text on surface contrast ${bodyOnSurface} must be >= 4.5:1`);

    // Muted text on canvas (> 4.5:1)
    const mutedOnCanvas = contrastRatio(textMuted, canvas);
    assert.ok(mutedOnCanvas >= 4.5, `muted text on canvas contrast ${mutedOnCanvas} must be >= 4.5:1`);

    // Accent cyan on canvas (> 3:1 for graphical UI / headings)
    const accentOnCanvas = contrastRatio(accent, canvas);
    assert.ok(accentOnCanvas >= 3.0, `accent on canvas contrast ${accentOnCanvas} must be >= 3.0:1`);
  });
});
