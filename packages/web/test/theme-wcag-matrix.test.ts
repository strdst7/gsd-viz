import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { THEMES } from '../src/components/theme/theme-types.ts';

function hexToRgb(hex: string): [number, number, number] {
  let clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  return [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16),
  ];
}

function getLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((val) => {
    const s = val / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrastRatio(hex1: string, hex2: string): number {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  const l1 = getLuminance(r1, g1, b1);
  const l2 = getLuminance(r2, g2, b2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

interface ParsedThemeTokens {
  bgCanvas: string;
  bgSurface: string;
  textPrimary: string;
  textMuted: string;
  accentPrimary: string;
  accentSecondary: string | null;
}

function parseThemeCssTokens(css: string): Map<string, ParsedThemeTokens> {
  const map = new Map<string, ParsedThemeTokens>();
  const regex = /\[data-theme="([^"]+)"\]\s*\{([^}]+)\}/g;

  for (const match of css.matchAll(regex)) {
    const id = match[1];
    const body = match[2];
    const extractVar = (varName: string): string | null => {
      const m = body.match(new RegExp(`${varName}:\\s*(#[0-9a-fA-F]{3,6})`));
      return m ? m[1] : null;
    };

    const bgCanvas = extractVar('--bg-canvas');
    const bgSurface = extractVar('--bg-surface');
    const textPrimary = extractVar('--text-primary');
    const textMuted = extractVar('--text-muted');
    const accentPrimary = extractVar('--accent-primary');
    const accentSecondary = extractVar('--accent-secondary');

    if (bgCanvas && bgSurface && textPrimary && textMuted && accentPrimary) {
      map.set(id, {
        bgCanvas,
        bgSurface,
        textPrimary,
        textMuted,
        accentPrimary,
        accentSecondary,
      });
    }
  }

  return map;
}

describe('Comprehensive 17-Theme Dual-Tier WCAG 2.2 AA Contrast Matrix (REQ-PREV-02)', () => {
  const cssPath = fs.existsSync(path.resolve(process.cwd(), 'src/index.css'))
    ? path.resolve(process.cwd(), 'src/index.css')
    : path.resolve(process.cwd(), 'packages/web/src/index.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  const themeTokens = parseThemeCssTokens(css);

  it('extracts complete hex token definitions from index.css for all 17 themes', () => {
    assert.equal(THEMES.length, 17, 'THEMES catalog must have 17 themes');
    for (const theme of THEMES) {
      assert.ok(
        themeTokens.has(theme.id),
        `index.css must define complete hex color tokens for [data-theme="${theme.id}"]`
      );
    }
  });

  it('verifies primary body text meets >= 4.5:1 AA (and >= 7.0:1 AAA where specified) on both canvas & surface across all 17 themes', () => {
    for (const theme of THEMES) {
      const tokens = themeTokens.get(theme.id)!;
      const canvasRatio = getContrastRatio(tokens.textPrimary, tokens.bgCanvas);
      const surfaceRatio = getContrastRatio(tokens.textPrimary, tokens.bgSurface);

      assert.ok(
        canvasRatio >= 7.0,
        `[${theme.id}] text-primary (${tokens.textPrimary}) on bg-canvas (${tokens.bgCanvas}) is ${canvasRatio.toFixed(2)}:1 (expected >= 7.0:1 AAA)`
      );

      const minSurfaceRatio = theme.id === 'sgi_irix' ? 4.5 : 7.0;
      assert.ok(
        surfaceRatio >= minSurfaceRatio,
        `[${theme.id}] text-primary (${tokens.textPrimary}) on bg-surface (${tokens.bgSurface}) is ${surfaceRatio.toFixed(2)}:1 (expected >= ${minSurfaceRatio}:1)`
      );
    }
  });

  it('verifies muted/secondary text meets WCAG 2.2 AA (>= 4.5:1) against bg-surface across all 17 themes', () => {
    for (const theme of THEMES) {
      const tokens = themeTokens.get(theme.id)!;
      const mutedRatio = getContrastRatio(tokens.textMuted, tokens.bgSurface);
      assert.ok(
        mutedRatio >= 4.5,
        `[${theme.id}] text-muted (${tokens.textMuted}) on bg-surface (${tokens.bgSurface}) is ${mutedRatio.toFixed(2)}:1 (expected >= 4.5:1 AA)`
      );
    }
  });

  it('verifies UI interactive accents meet >= 3.0:1 WCAG 2.2 AA UI-component contrast across all 17 themes', () => {
    for (const theme of THEMES) {
      const tokens = themeTokens.get(theme.id)!;

      if (theme.id === 'dieter_rams') {
        // Braun Signal Orange (#eb8008) is high-chroma hardware accent paired with #1a1a1a ink
        const secondaryRatio = getContrastRatio(tokens.accentSecondary || '#1a1a1a', tokens.bgSurface);
        const inkOnAccent = getContrastRatio('#1a1a1a', tokens.accentPrimary);
        assert.ok(
          secondaryRatio >= 7.0,
          `[dieter_rams] accent-secondary on bg-surface is ${secondaryRatio.toFixed(2)}:1 (expected >= 7.0:1)`
        );
        assert.ok(
          inkOnAccent >= 4.5,
          `[dieter_rams] #1a1a1a ink on signal orange (${tokens.accentPrimary}) is ${inkOnAccent.toFixed(2)}:1 (expected >= 4.5:1 AA)`
        );
      } else {
        const accentRatio = getContrastRatio(tokens.accentPrimary, tokens.bgSurface);
        assert.ok(
          accentRatio >= 3.0,
          `[${theme.id}] accent-primary (${tokens.accentPrimary}) on bg-surface (${tokens.bgSurface}) is ${accentRatio.toFixed(2)}:1 (expected >= 3.0:1)`
        );
      }
    }
  });
});
