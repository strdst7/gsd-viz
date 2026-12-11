import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { THEMES, getThemeGeometry } from '../src/components/theme/theme-types.ts';

describe('Theme Typography Metadata & Web Font Infrastructure (REQ-STYLE-01..05)', () => {
  it('every theme in THEMES defines non-empty fontHeadline, fontBody, and fontMono', () => {
    assert.ok(THEMES.length >= 11, 'Must have at least 11 registered themes');
    for (const theme of THEMES) {
      assert.ok(theme.fontHeadline && theme.fontHeadline.trim().length > 0, `Theme ${theme.id} must define fontHeadline`);
      assert.ok(theme.fontBody && theme.fontBody.trim().length > 0, `Theme ${theme.id} must define fontBody`);
      assert.ok(theme.fontMono && theme.fontMono.trim().length > 0, `Theme ${theme.id} must define fontMono`);
    }
  });

  it('REQ-STYLE-01: cyberpunk specifies authentic Space Mono and JetBrains Mono typography', () => {
    const cp = THEMES.find((t) => t.id === 'cyberpunk');
    assert.ok(cp, 'cyberpunk theme exists');
    assert.equal(cp.fontHeadline, 'Space Mono');
    assert.equal(cp.fontBody, 'JetBrains Mono');
    assert.equal(cp.fontMono, 'JetBrains Mono');
    assert.equal(cp.accentColor, '#ffee00', 'cyberpunk primary accent must be authentic neon yellow');
  });

  it('REQ-STYLE-02: terminal specifies authentic VT323 and Chivo Mono typography', () => {
    const term = THEMES.find((t) => t.id === 'terminal');
    assert.ok(term, 'terminal theme exists');
    assert.equal(term.fontHeadline, 'VT323');
    assert.equal(term.fontBody, 'Chivo Mono');
    assert.equal(term.fontMono, 'VT323');
    assert.equal(term.accentColor, '#00ff66', 'terminal accent must be phosphor green');
  });

  it('REQ-STYLE-03: paper specifies authentic Newsreader serif and Plus Jakarta Sans typography', () => {
    const paper = THEMES.find((t) => t.id === 'paper');
    assert.ok(paper, 'paper theme exists');
    assert.equal(paper.fontHeadline, 'Newsreader');
    assert.equal(paper.fontBody, 'Plus Jakarta Sans');
    assert.equal(paper.fontMono, 'JetBrains Mono');
  });

  it('REQ-STYLE-04: blueprint and blueprint_cad specify Space Grotesk and JetBrains Mono', () => {
    const bp = THEMES.find((t) => t.id === 'blueprint');
    const cad = THEMES.find((t) => t.id === 'blueprint_cad');
    assert.ok(bp, 'blueprint exists');
    assert.ok(cad, 'blueprint_cad exists');
    assert.equal(bp.fontHeadline, 'Space Grotesk');
    assert.equal(bp.fontBody, 'JetBrains Mono');
    assert.equal(cad.fontHeadline, 'Space Grotesk');
    assert.equal(cad.fontBody, 'JetBrains Mono');
  });

  it('REQ-STYLE-05: wipeout and tokyo themes retain Barlow Condensed, Rajdhani, and Share Tech Mono', () => {
    const themesToCheck = ['wipeout_light', 'wipeout_dark', 'tokyo_shinjuku', 'tokyo_akihabara', 'tokyo_ginza'];
    for (const id of themesToCheck) {
      const theme = THEMES.find((t) => t.id === id);
      assert.ok(theme, `${id} exists`);
      assert.equal(theme.fontHeadline, 'Barlow Condensed');
      assert.equal(theme.fontBody, 'Rajdhani');
      assert.equal(theme.fontMono, 'Share Tech Mono');
    }
  });

  it('every theme in THEMES has a matching geometry profile matching getThemeGeometry(theme.id)', () => {
    for (const theme of THEMES) {
      assert.equal(getThemeGeometry(theme.id), theme.geometry, `Theme ${theme.id} geometry must match getThemeGeometry`);
    }
  });

  it('index.html contains preconnect and google fonts link for all authentic font families', () => {
    const possiblePaths = [
      path.resolve(process.cwd(), 'index.html'),
      path.resolve(process.cwd(), 'packages/web/index.html'),
    ];
    let htmlPath = possiblePaths.find((p) => fs.existsSync(p));
    assert.ok(htmlPath, 'index.html must exist');

    const htmlContent = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(htmlContent.includes('fonts.googleapis.com'), 'Must link Google Fonts');
    assert.ok(htmlContent.includes('VT323'), 'Must include VT323 font');
    assert.ok(htmlContent.includes('Chivo+Mono'), 'Must include Chivo Mono font');
    assert.ok(htmlContent.includes('Newsreader'), 'Must include Newsreader font');
    assert.ok(htmlContent.includes('Plus+Jakarta+Sans'), 'Must include Plus Jakarta Sans font');
    assert.ok(htmlContent.includes('Space+Mono'), 'Must include Space Mono font');
    assert.ok(htmlContent.includes('Space+Grotesk'), 'Must include Space Grotesk font');
    assert.ok(htmlContent.includes('JetBrains+Mono'), 'Must include JetBrains Mono font');
  });
});
