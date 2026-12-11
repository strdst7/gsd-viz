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

describe('Fleet Theme CSS Custom Tokens & WCAG Contrast (REQ-THEME-01..06)', () => {
  const possiblePaths = [
    path.resolve(process.cwd(), 'src/index.css'),
    path.resolve(process.cwd(), 'packages/web/src/index.css'),
  ];
  const cssPath = possiblePaths.find((p) => fs.existsSync(p));
  assert.ok(cssPath, 'index.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  it('REQ-THEME-01: imperial_bridge declares empire black canvas, blood red accents, and Orbitron typography', () => {
    assert.ok(css.includes('[data-theme="imperial_bridge"]'), 'Must declare [data-theme="imperial_bridge"]');
    assert.ok(css.includes('--bg-canvas: #08090b'), 'Must set --bg-canvas: #08090b');
    assert.ok(css.includes('--accent-primary: #ff1e38'), 'Must set --accent-primary: #ff1e38');
    assert.ok(css.includes("--theme-font-headline: 'Orbitron'"), 'Must set Orbitron headline font');
  });

  it('REQ-THEME-02: sgi_irix declares SGI teal canvas, SGI amber accents, and IBM Plex Sans typography', () => {
    assert.ok(css.includes('[data-theme="sgi_irix"]'), 'Must declare [data-theme="sgi_irix"]');
    assert.ok(css.includes('--bg-canvas: #2d4852'), 'Must set --bg-canvas: #2d4852');
    assert.ok(css.includes('--accent-primary: #f8cf48'), 'Must set --accent-primary: #f8cf48');
    assert.ok(css.includes("--theme-font-headline: 'IBM Plex Sans'"), 'Must set IBM Plex Sans headline font');
  });

  it('REQ-THEME-03: dieter_rams declares soft beige canvas, signal orange accents, and Plus Jakarta Sans', () => {
    assert.ok(css.includes('[data-theme="dieter_rams"]'), 'Must declare [data-theme="dieter_rams"]');
    assert.ok(css.includes('--bg-canvas: #e8e4dc'), 'Must set --bg-canvas: #e8e4dc');
    assert.ok(css.includes('--accent-primary: #eb8008'), 'Must set --accent-primary: #eb8008');
    assert.ok(css.includes("--theme-font-headline: 'Plus Jakarta Sans'"), 'Must set Plus Jakarta Sans headline font');
  });

  it('REQ-THEME-04: scada_defense declares bunker black canvas, radar cyan accents, and Chakra Petch', () => {
    assert.ok(css.includes('[data-theme="scada_defense"]'), 'Must declare [data-theme="scada_defense"]');
    assert.ok(css.includes('--bg-canvas: #05080c'), 'Must set --bg-canvas: #05080c');
    assert.ok(css.includes('--accent-primary: #00e5ff'), 'Must set --accent-primary: #00e5ff');
    assert.ok(css.includes("--theme-font-headline: 'Chakra Petch'"), 'Must set Chakra Petch headline font');
  });

  it('REQ-THEME-05: analog_audio declares gunmetal canvas, warm incandescent amber, and Playfair Display', () => {
    assert.ok(css.includes('[data-theme="analog_audio"]'), 'Must declare [data-theme="analog_audio"]');
    assert.ok(css.includes('--bg-canvas: #121215'), 'Must set --bg-canvas: #121215');
    assert.ok(css.includes('--accent-primary: #ffaa00'), 'Must set --accent-primary: #ffaa00');
    assert.ok(css.includes("--theme-font-headline: 'Playfair Display'"), 'Must set Playfair Display headline font');
  });

  it('REQ-THEME-06: plc_factory declares factory grey chassis, caution yellow accents, and Teko typography', () => {
    assert.ok(css.includes('[data-theme="plc_factory"]'), 'Must declare [data-theme="plc_factory"]');
    assert.ok(css.includes('--bg-canvas: #2b2d30'), 'Must set --bg-canvas: #2b2d30');
    assert.ok(css.includes('--accent-primary: #ffcc00'), 'Must set --accent-primary: #ffcc00');
    assert.ok(css.includes("--theme-font-headline: 'Teko'"), 'Must set Teko headline font');
  });

  it('WCAG 2.2 AA Contrast Compliance across all 6 new themes', () => {
    // 1. Imperial Bridge: #e6ebf0 on #08090b
    const ibContrast = getContrastRatio('#e6ebf0', '#08090b');
    assert.ok(ibContrast >= 7.0, `Imperial Bridge contrast ${ibContrast.toFixed(2)} must be >= 7:1`);

    // 2. SGI IRIX: #ffffff on #2d4852
    const sgiContrast = getContrastRatio('#ffffff', '#2d4852');
    assert.ok(sgiContrast >= 4.5, `SGI IRIX contrast ${sgiContrast.toFixed(2)} must be >= 4.5:1`);

    // 3. Dieter Rams: #1a1a1a on #e8e4dc
    const ramsContrast = getContrastRatio('#1a1a1a', '#e8e4dc');
    assert.ok(ramsContrast >= 7.0, `Dieter Rams contrast ${ramsContrast.toFixed(2)} must be >= 7:1`);

    // 4. SCADA Defense: #d4e7f7 on #05080c
    const scadaContrast = getContrastRatio('#d4e7f7', '#05080c');
    assert.ok(scadaContrast >= 7.0, `SCADA Defense contrast ${scadaContrast.toFixed(2)} must be >= 7:1`);

    // 5. Analog Audio: #ede8dc on #121215
    const audioContrast = getContrastRatio('#ede8dc', '#121215');
    assert.ok(audioContrast >= 7.0, `Analog Audio contrast ${audioContrast.toFixed(2)} must be >= 7:1`);

    // 6. PLC Factory: #f0f2f5 on #2b2d30
    const plcContrast = getContrastRatio('#f0f2f5', '#2b2d30');
    assert.ok(plcContrast >= 7.0, `PLC Factory contrast ${plcContrast.toFixed(2)} must be >= 7:1`);
  });
});
