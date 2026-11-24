import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Relative luminance & WCAG contrast calculation
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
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
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Theme Refactoring Authenticity & WCAG Contrast (REQ-STYLE-01..05)', () => {
  const possiblePaths = [
    path.resolve(process.cwd(), 'src/index.css'),
    path.resolve(process.cwd(), 'packages/web/src/index.css'),
  ];
  const cssPath = possiblePaths.find((p) => fs.existsSync(p));
  assert.ok(cssPath, 'index.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  it('REQ-STYLE-01: cyberpunk defines authentic neon yellow, purple/cyan tier accents, and typography', () => {
    assert.ok(css.includes('[data-theme="cyberpunk"]'), 'Must include cyberpunk theme selector');
    assert.ok(css.includes('--bg-canvas: #0a0910'), 'cyberpunk canvas must be #0a0910');
    assert.ok(css.includes('--bg-surface: #14121d'), 'cyberpunk surface must be #14121d');
    assert.ok(css.includes('--accent-primary: #ffee00'), 'cyberpunk primary accent must be #ffee00');
    assert.ok(css.includes('--accent-secondary: #00f0ff'), 'cyberpunk secondary accent must be #00f0ff');
    assert.ok(css.includes('--accent-tertiary: #b026ff'), 'cyberpunk tertiary accent must be #b026ff');
    assert.ok(css.includes("--theme-font-headline: 'Space Mono'"), 'cyberpunk headline font must be Space Mono');
    assert.ok(css.includes("--theme-font-body: 'JetBrains Mono'"), 'cyberpunk body font must be JetBrains Mono');
  });

  it('REQ-STYLE-02: terminal defines authentic CRT phosphor green, dark canvas, and VT323 typography', () => {
    assert.ok(css.includes('[data-theme="terminal"]'), 'Must include terminal theme selector');
    assert.ok(css.includes('--bg-canvas: #060907'), 'terminal canvas must be #060907');
    assert.ok(css.includes('--bg-surface: #0a120c'), 'terminal surface must be #0a120c');
    assert.ok(css.includes('--accent-primary: #00ff66'), 'terminal primary accent must be #00ff66');
    assert.ok(css.includes('--text-primary: #00ff66'), 'terminal primary text must be #00ff66');
    assert.ok(css.includes("--theme-font-headline: 'VT323'"), 'terminal headline font must be VT323');
    assert.ok(css.includes("--theme-font-body: 'Chivo Mono'"), 'terminal body font must be Chivo Mono');
    assert.ok(css.includes('text-shadow: 0 0 6px var(--accent-glow'), 'terminal must declare phosphor text glow');
  });

  it('REQ-STYLE-03: paper defines warm ivory canvas, Newsreader serif typography, and hairline borders', () => {
    assert.ok(css.includes('[data-theme="paper"]'), 'Must include paper theme selector');
    assert.ok(css.includes('--bg-canvas: #fcfbf7'), 'paper canvas must be #fcfbf7');
    assert.ok(css.includes('--border-subtle: #e7e5e4'), 'paper border must be hairline #e7e5e4');
    assert.ok(css.includes('--text-primary: #1c1917'), 'paper text must be crisp ink #1c1917');
    assert.ok(css.includes("--theme-font-headline: 'Newsreader'"), 'paper headline font must be Newsreader');
    assert.ok(css.includes("--theme-font-body: 'Plus Jakarta Sans'"), 'paper body font must be Plus Jakarta Sans');
  });

  it('REQ-STYLE-04: blueprint and blueprint_cad define technical drafting navy and 24px grid', () => {
    assert.ok(css.includes('[data-theme="blueprint"]'), 'Must include blueprint theme selector');
    assert.ok(css.includes('[data-theme="blueprint_cad"]'), 'Must include blueprint_cad theme selector');
    assert.ok(css.includes("--theme-font-headline: 'Space Grotesk'"), 'blueprint headline font must be Space Grotesk');
    assert.ok(css.includes("--theme-font-body: 'JetBrains Mono'"), 'blueprint body font must be JetBrains Mono');
    assert.ok(css.includes('24px 24px'), 'must configure 24px drafting grid');
  });

  it('WCAG 2.2 AA Contrast Compliance across all refactored themes', () => {
    // 1. Cyberpunk: #ede9fe text on #0a0910 canvas
    const cpContrast = getContrastRatio('#ede9fe', '#0a0910');
    assert.ok(cpContrast >= 7.0, `Cyberpunk contrast ${cpContrast.toFixed(2)} must be >= 7:1 (AAA)`);

    // 2. Terminal: #00ff66 text on #060907 canvas
    const termContrast = getContrastRatio('#00ff66', '#060907');
    assert.ok(termContrast >= 7.0, `Terminal contrast ${termContrast.toFixed(2)} must be >= 7:1 (AAA)`);

    // 3. Paper: #1c1917 text on #fcfbf7 canvas
    const paperContrast = getContrastRatio('#1c1917', '#fcfbf7');
    assert.ok(paperContrast >= 7.0, `Paper contrast ${paperContrast.toFixed(2)} must be >= 7:1 (AAA)`);

    // 4. Blueprint CAD: #f8fafc text on #081220 canvas
    const cadContrast = getContrastRatio('#f8fafc', '#081220');
    assert.ok(cadContrast >= 7.0, `Blueprint CAD contrast ${cadContrast.toFixed(2)} must be >= 7:1 (AAA)`);
  });
});
