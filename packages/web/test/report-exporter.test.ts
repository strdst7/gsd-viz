import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeSnapshotJson } from '../src/lib/export/report-sanitizer.ts';
import { compileReportHtml } from '../src/lib/export/report-template.ts';
import { generateReportHtml, formatReportFileName, sanitizeSnapshotPaths } from '../src/lib/export/report-generator.ts';
import type { ProjectSnapshot } from '@gsd-viz/shared';

const mockSnapshot: ProjectSnapshot = {
  milestone: 'v2.1',
  rootPath: 'C:\\Users\\Developer\\SecretProject\\Workspace',
  phases: [
    {
      id: '48',
      number: 48,
      name: 'Interactive Single-File Exporter',
      status: 'in_progress',
      description: 'Single-file zero-network report generator with </script> safe escaping.',
      plans: [
        {
          id: '48-01',
          name: 'Core Bundler',
          status: 'complete',
          tasks: [],
        },
      ],
      dependsOn: [],
    },
  ],
};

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

describe('Inlined Theme Token & Asset Bundle Template Compiler (EXPO-02, T-48-02)', () => {
  it('compiles standalone HTML5 with zero external network links or CDN imports', () => {
    const html = compileReportHtml({
      snapshot: mockSnapshot,
      theme: 'cyberpunk',
      customTitle: 'Audit Test Report',
    });

    // Zero CDN / external stylesheet links or script tags
    assert.strictEqual(html.includes('http://'), false);
    assert.strictEqual(html.includes('https://'), false);
    assert.strictEqual(html.includes('<link rel="stylesheet"'), false);

    // Contains inlined styles and theme tags
    assert.strictEqual(html.includes('data-theme="cyberpunk"'), true);
    assert.strictEqual(html.includes('data-geometry="cyberpunk"'), true);
    assert.strictEqual(html.includes('<style>'), true);
    assert.strictEqual(html.includes('id="gsd-snapshot-data"'), true);

    // Executive summary print media query is defined
    assert.strictEqual(html.includes('@media print'), true);
    assert.strictEqual(html.includes('print-executive-summary'), true);
  });

  it('sanitizes local path disclosure (T-48-02)', () => {
    const clean = sanitizeSnapshotPaths(mockSnapshot);
    assert.strictEqual(clean.rootPath, 'Workspace');
    assert.strictEqual(clean.rootPath.includes('C:\\Users'), false);
  });

  it('formats report file name following gsd-viz-report-[milestone]-[date].html format (EXPO-01, D-02)', () => {
    const d = new Date('2026-11-30T00:00:00Z');
    const filename = formatReportFileName('v2.1 Timeline Scrubber', d);
    assert.strictEqual(filename, 'gsd-viz-report-v2-1-timeline-scrubber-2026-11-30.html');
  });

  it('generateReportHtml reports compilation stages through onProgress callback', async () => {
    const stages: string[] = [];
    const html = await generateReportHtml(
      {
        snapshot: mockSnapshot,
        theme: 'wipeout',
      },
      (stage, percent, message) => {
        stages.push(stage);
      }
    );

    assert.ok(html.length > 500);
    assert.deepStrictEqual(stages, [
      'extracting_snapshot',
      'inlining_morphology',
      'sanitizing_data',
      'generating_bundle',
      'complete',
    ]);
  });
});
