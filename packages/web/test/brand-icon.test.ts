import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');

const iconMarkPath = path.join(rootDir, 'brand/gsd-viz_icon_mark.svg');
const lockupPath = path.join(rootDir, 'brand/gsd-viz_lockup.svg');
const faviconPath = path.join(rootDir, 'packages/web/public/favicon.svg');

describe('Brand SVG Vector Asset Normalization', () => {
  it('validates physical asset existence for icon mark, lockup, and favicon', () => {
    assert.ok(fs.existsSync(iconMarkPath), 'brand/gsd-viz_icon_mark.svg must exist');
    assert.ok(fs.existsSync(lockupPath), 'brand/gsd-viz_lockup.svg must exist');
    assert.ok(fs.existsSync(faviconPath), 'packages/web/public/favicon.svg must exist');
  });

  it('verifies 512x512 viewBox on mark and 280x48 viewBox on lockup', () => {
    const markContent = fs.readFileSync(iconMarkPath, 'utf8');
    const lockupContent = fs.readFileSync(lockupPath, 'utf8');

    assert.match(markContent, /viewBox=["']0 0 512 512["']/, 'Icon mark must define 0 0 512 512 viewBox');
    assert.match(lockupContent, /viewBox=["']0 0 280 48["']/, 'Brand lockup must define 0 0 280 48 viewBox');
  });

  it('guarantees zero occurrences of transform matrix bloat (BRD-01)', () => {
    const markContent = fs.readFileSync(iconMarkPath, 'utf8');
    const lockupContent = fs.readFileSync(lockupPath, 'utf8');
    const faviconContent = fs.readFileSync(faviconPath, 'utf8');

    assert.doesNotMatch(markContent, /matrix\(/i, 'Icon mark must have zero matrix() transforms');
    assert.doesNotMatch(lockupContent, /matrix\(/i, 'Lockup must have zero matrix() transforms');
    assert.doesNotMatch(faviconContent, /matrix\(/i, 'Favicon must have zero matrix() transforms');
  });

  it('verifies presence of all 7 chevron path facets and 16 dot matrix pins', () => {
    const markContent = fs.readFileSync(iconMarkPath, 'utf8');

    // Expected chevron facet fills
    const expectedFills = [
      '#302f2d', // 1. Base dark chevron
      '#302c2b', // 2. Dark slate right outer stripe
      '#cf5030', // 3. Red main chevron
      '#cd4a2e', // 4. Red/orange center-left & 5. Left stripe outline
      '#4e472b', // 6. Dark olive right stripe
      '#75714b', // 7. Olive right flange
    ];

    for (const fill of expectedFills) {
      assert.ok(
        markContent.includes(fill),
        `Icon mark must contain chevron facet with fill="${fill}"`
      );
    }

    // Verify 7 <path> elements
    const pathMatches = markContent.match(/<path\b/g);
    assert.equal(pathMatches?.length, 7, 'Icon mark must contain exactly 7 chevron path facets');

    // Verify 16 <rect> dot matrix pins
    const rectMatches = markContent.match(/<rect\b/g);
    assert.equal(rectMatches?.length, 16, 'Icon mark must contain exactly 16 dot matrix pin rects');
  });

  it('guarantees packages/web/public/favicon.svg is byte-for-byte identical to brand/gsd-viz_icon_mark.svg', () => {
    const markContent = fs.readFileSync(iconMarkPath, 'utf8');
    const faviconContent = fs.readFileSync(faviconPath, 'utf8');

    assert.equal(markContent, faviconContent, 'favicon.svg must be identical to icon_mark.svg');
  });

  it('enforces STRIDE T-10-01 mitigation against SVG tampering or script injection', () => {
    const files = [iconMarkPath, lockupPath, faviconPath];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(content, /<script\b/i, `${file} must not contain <script> tags`);
      assert.doesNotMatch(content, /<foreignObject\b/i, `${file} must not contain <foreignObject> tags`);
      assert.doesNotMatch(content, /on\w+=/i, `${file} must not contain inline event handlers`);
      assert.doesNotMatch(content, /javascript:/i, `${file} must not contain javascript: URIs`);
    }
  });
});
