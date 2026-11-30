import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeSnapshotJson } from '../src/lib/export/report-sanitizer.ts';

describe('Safe Unicode Snapshot Sanitizer (EXPO-04, T-48-01)', () => {
  it('replaces </script> with \\u003c/script\\u003e and <script with \\u003cscript', () => {
    const malicious = {
      description: 'Attempting breakout </script><script>alert("pwned")</script>',
      title: '</SCRIPT><script src="https://evil.com/evil.js"></script>',
    };

    const sanitized = sanitizeSnapshotJson(malicious);

    // Must not contain raw literal <script or </script>
    assert.strictEqual(sanitized.includes('</script>'), false);
    assert.strictEqual(sanitized.includes('</SCRIPT>'), false);
    assert.strictEqual(sanitized.includes('<script'), false);
    assert.strictEqual(sanitized.includes('\\u003c/script\\u003e'), true);
    assert.strictEqual(sanitized.includes('\\u003cscript'), true);
  });

  it('escapes &, <, > without corrupting valid JSON structures', () => {
    const payload = {
      name: 'Tom & Jerry <cartoon> > "anime"',
      math: 'x < y && y > z',
      nested: {
        rawAmpersand: 'rock & roll',
      },
    };

    const sanitized = sanitizeSnapshotJson(payload);

    assert.strictEqual(sanitized.includes('&'), false);
    assert.strictEqual(sanitized.includes('<'), false);
    assert.strictEqual(sanitized.includes('>'), false);
    assert.strictEqual(sanitized.includes('\\u0026'), true);
    assert.strictEqual(sanitized.includes('\\u003c'), true);
    assert.strictEqual(sanitized.includes('\\u003e'), true);
  });

  it('JSON.parse(sanitized) reproduces exact original object structure without loss of fidelity', () => {
    const complexData = {
      milestone: 'v2.1',
      phases: [
        {
          id: '48',
          name: 'Standalone & Interactive <Single-File> Exporter',
          markdown: '# Phase 48\n\n```html\n</script><script>alert(1)</script>\n```\nFormula: 1 < 2 & 3 > 2',
          numbers: [1, 2, 3.14, -42],
          boolean: true,
          nullVal: null,
        },
      ],
      unicode: '🚀 日本語 ñoño €',
    };

    const sanitized = sanitizeSnapshotJson(complexData);
    const parsed = JSON.parse(sanitized);

    assert.deepStrictEqual(parsed, complexData);
  });
});
