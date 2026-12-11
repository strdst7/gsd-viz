import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { sanitizeSnapshotJson } from '../src/lib/export/report-sanitizer.ts';
import { compileReportHtml } from '../src/lib/export/report-template.ts';
import { generateReportHtml, formatReportFileName, sanitizeSnapshotPaths } from '../src/lib/export/report-generator.ts';
import { ExportProgressModal } from '../src/components/export/ExportProgressModal.tsx';
import type { ProjectSnapshot } from '@gsd-viz/shared';

const mockSnapshot: ProjectSnapshot = {
  projectName: 'gsd-viz',
  workspaceRoot: 'C:\\Users\\Developer\\SecretProject\\Workspace',
  lastUpdated: new Date().toISOString(),
  milestones: [
    {
      id: 'm-2.1',
      name: 'v2.1',
      status: 'in-progress',
      phases: [],
    },
  ],
  requirements: [],
  state: {
    activePhase: '48',
    activePlan: '48-01',
    milestone: 'v2.1',
    milestone_name: 'v2.1 Timeline Scrubber',
    decisions: [],
    blockers: [],
    metrics: {
      totalPhases: 1,
      completedPhases: 0,
      totalPlans: 1,
      completedPlans: 1,
      totalRequirements: 5,
      completedRequirements: 3,
      percentComplete: 60,
    },
  },
  phases: [
    {
      number: 48,
      name: 'Interactive Single-File Exporter',
      slug: '48-interactive-single-file-exporter',
      status: 'in-progress',
      goal: 'Single-file zero-network report generator with </script> safe escaping.',
      requirements: ['EXPO-01', 'EXPO-02', 'EXPO-04'],
      plans: [
        {
          id: '48-01',
          phase: '48',
          plan: '01',
          wave: 1,
          depends_on: [],
          requirements: ['EXPO-01'],
          files_modified: [],
          status: 'completed',
          tasks: [],
        },
      ],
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
    assert.strictEqual(clean.workspaceRoot, 'Workspace');
    assert.strictEqual(clean.workspaceRoot.includes('C:\\Users'), false);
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
      (stage, _percent, _message) => {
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

describe('Export Progress Modal & File Download Pipeline (EXPO-01, REQ-SHL-03)', () => {
  it('renders decoupled modal shell with accessible dialog role and ChamferCard carrier', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExportProgressModal, {
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes('role="dialog"'), 'must have role="dialog"');
    assert.ok(html.includes('aria-modal="true"'), 'must have aria-modal="true"');
    assert.ok(html.includes('pointer-events-none z-0'), 'must render decoupled background shell');
    assert.ok(html.includes('relative z-10 flex flex-col flex-1'), 'must render interactive foreground container');
    assert.ok(html.includes('Export Standalone HTML Report'), 'must render modal header title');
  });

  it('returns null when isOpen is false', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExportProgressModal, {
        isOpen: false,
        onClose: () => {},
      })
    );
    assert.strictEqual(html, '');
  });
});
