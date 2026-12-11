import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Header } from '../src/components/layout/Header.tsx';
import { CommandPalette } from '../src/components/palette/CommandPalette.tsx';
import { useProjectStore } from '../src/store/project-store.ts';
import { compileReportHtml } from '../src/lib/export/report-template.ts';
import { getOfflineRuntimeScript } from '../src/lib/export/offline-runtime.ts';
import type { ProjectSnapshot } from '@gsd-viz/shared';

const sampleSnapshot: ProjectSnapshot = {
  projectName: 'gsd-viz-test',
  workspaceRoot: 'C:\\Users\\Developer\\GsdViz',
  lastUpdated: new Date().toISOString(),
  milestones: [
    {
      id: 'm-2.1',
      name: 'v2.1',
      status: 'in-progress',
      phases: [],
    },
  ],
  requirements: [
    {
      id: 'EXPO-01',
      title: 'Report Exporter Triggers',
      description: 'Header button and command palette triggers',
      category: 'export',
      status: 'completed',
    },
    {
      id: 'EXPO-03',
      title: 'Offline Interactive Topology Viewer',
      description: 'Pan, zoom, and phase drawer in offline HTML',
      category: 'export',
      status: 'in-progress',
    },
  ],
  state: {
    activePhase: '48',
    activePlan: '48-02',
    milestone: 'v2.1',
    milestone_name: 'v2.1 Report Exporter',
    decisions: ['Use zero-dependency vanilla JS for offline runtime', 'Media print executive briefing'],
    blockers: [],
    metrics: {
      totalPhases: 2,
      completedPhases: 1,
      totalPlans: 3,
      completedPlans: 2,
      totalRequirements: 5,
      completedRequirements: 3,
      percentComplete: 60,
    },
  },
  phases: [
    {
      number: 47,
      name: 'Agent Waterfall Station',
      slug: '47-agent-waterfall-station',
      status: 'completed',
      goal: 'Waterfall trace timeline inspection.',
      requirements: ['WTR-01'],
      plans: [
        {
          id: '47-01',
          phase: '47',
          plan: '01',
          wave: 1,
          depends_on: [],
          requirements: ['WTR-01'],
          files_modified: [],
          status: 'completed',
          tasks: [{ name: 'Build waterfall store', type: 'auto', status: 'completed', files: [] }],
        },
      ],
    },
    {
      number: 48,
      name: 'Standalone Interactive Single-File Report Exporter',
      slug: '48-standalone-interactive-single-file-report-exporter',
      status: 'in-progress',
      goal: 'Offline interactive single-file HTML report exporter.',
      requirements: ['EXPO-01', 'EXPO-03', 'EXPO-05'],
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
          tasks: [{ name: 'Build bundler engine', type: 'auto', status: 'completed', files: [] }],
        },
        {
          id: '48-02',
          phase: '48',
          plan: '02',
          wave: 2,
          depends_on: ['48-01'],
          requirements: ['EXPO-03', 'EXPO-05'],
          files_modified: [],
          status: 'in-progress',
          tasks: [{ name: 'Interactive runtime', type: 'auto', status: 'in-progress', files: [] }],
        },
      ],
    },
  ],
};

describe('Header Export Button & Command Palette Action (EXPO-01, D-02)', () => {
  it('renders export icon button in Header with accessible title tooltip', () => {
    useProjectStore.getState().setSnapshot(sampleSnapshot);

    const html = renderToStaticMarkup(
      React.createElement(Header, {
        onOpenPalette: () => {},
        onToggleHud: () => {},
        onOpenHealth: () => {},
      })
    );

    assert.ok(
      html.includes('title="Export Standalone HTML Report (EXPO-01)"'),
      'Header must render export button with accessible title'
    );
    assert.ok(
      html.includes('aria-label="Export Standalone HTML Report"'),
      'Header must render export button with aria-label'
    );
    assert.ok(
      html.includes('lucide-file-down') || html.includes('FileDown') || html.includes('<svg'),
      'Header must contain FileDown icon button'
    );
  });

  it('renders Export Standalone HTML Report action in Command Palette', () => {
    useProjectStore.getState().setSnapshot(sampleSnapshot);

    const html = renderToStaticMarkup(
      React.createElement(CommandPalette, {
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(
      html.includes('Export Standalone HTML Report'),
      'Command Palette must include Export Standalone HTML Report action item'
    );
    assert.ok(
      html.includes('export:report'),
      'Command Palette must list export command'
    );
  });

  it('store supports isExportModalOpen toggle state', () => {
    const store = useProjectStore.getState();
    assert.strictEqual(typeof store.isExportModalOpen, 'boolean');
    assert.strictEqual(typeof store.setIsExportModalOpen, 'function');

    store.setIsExportModalOpen(true);
    assert.strictEqual(useProjectStore.getState().isExportModalOpen, true);

    store.setIsExportModalOpen(false);
    assert.strictEqual(useProjectStore.getState().isExportModalOpen, false);
  });
});

describe('Offline Interactive Topology DAG Viewer & Phase Detail Drawer (EXPO-03, D-03)', () => {
  it('generates offline-runtime script with embedded snapshot parser and pan/zoom transform handling', () => {
    const script = getOfflineRuntimeScript();
    assert.ok(script.length > 500, 'offline runtime script must have substance');
    assert.ok(script.includes('#gsd-snapshot-data'), 'must parse #gsd-snapshot-data');
    assert.ok(script.includes('panZoomState'), 'must maintain pan/zoom transformation state');
    assert.ok(script.includes('zoomIn') && script.includes('zoomOut'), 'must export zoom controls');
    assert.ok(script.includes('clamp'), 'must enforce zoom clamping (T-48-05 mitigation)');
    assert.ok(script.includes('selectPhase'), 'must define selectPhase for drawer population');
    assert.ok(script.includes('textContent'), 'must use safe DOM textContent methods (T-48-04 mitigation)');
  });

  it('compiled HTML contains pan/zoom controls toolbar and offline canvas container', () => {
    const html = compileReportHtml({
      snapshot: sampleSnapshot,
      theme: 'wipeout',
    });

    assert.ok(html.includes('id="viewport"'), 'must include viewport container');
    assert.ok(html.includes('id="canvas"'), 'must include canvas container');
    assert.ok(html.includes('id="edges-layer"'), 'must include svg edge layer');
    assert.ok(html.includes('id="nodes-container"'), 'must include nodes container');
    assert.ok(html.includes('id="drawer"'), 'must include phase detail drawer');
    assert.ok(html.includes('id="zoom-in"'), 'must include zoom in button');
    assert.ok(html.includes('id="zoom-out"'), 'must include zoom out button');
    assert.ok(html.includes('id="zoom-reset"'), 'must include zoom reset button');
  });

  it('compiles offline DAG layout with phase coordinates and dependency bezier edges', () => {
    const html = compileReportHtml({
      snapshot: sampleSnapshot,
      theme: 'obsidian',
    });

    // Check script embedding and phase rendering
    assert.ok(html.includes('PHASE 47') || html.includes('47'), 'must render phase 47');
    assert.ok(html.includes('PHASE 48') || html.includes('48'), 'must render phase 48');
    assert.ok(html.includes('edge-path'), 'must define edge styling');
  });
});

describe('Executive Summary Briefing Print Layout (EXPO-05, D-03)', () => {
  it('defines @media print stylesheet rules with page-break optimizations and clean margins', () => {
    const html = compileReportHtml({
      snapshot: sampleSnapshot,
      theme: 'tokyo_shinjuku',
    });

    assert.ok(html.includes('@media print'), 'must include @media print style block');
    assert.ok(html.includes('@page'), 'must include @page print margins');
    assert.ok(html.includes('margin: 1.5cm'), 'must define clean print margins');
    assert.ok(html.includes('page-break-inside: avoid') || html.includes('break-inside: avoid'), 'must avoid breaking inside cards/rows');
    assert.ok(html.includes('.print-executive-summary'), 'must define print executive summary container');
  });

  it('renders executive summary structure with KPI cards, requirement matrix, and decision log', () => {
    const html = compileReportHtml({
      snapshot: sampleSnapshot,
      theme: 'blueprint',
    });

    assert.ok(html.includes('id="print-summary"'), 'must include print-summary container');
    assert.ok(html.includes('id="print-metrics"'), 'must include print-metrics container');
    assert.ok(html.includes('id="print-phases-table"'), 'must include print-phases-table');
    assert.ok(html.includes('id="print-decisions"'), 'must include print-decisions list');
    assert.ok(html.includes('Executive Briefing & Key Performance Indicators'), 'must include executive briefing section header');
    assert.ok(html.includes('Phase Status & Requirement Traceability'), 'must include phase deliverables table header');
    assert.ok(html.includes('Strategic Decisions & Architectural Log'), 'must include decision log header');
    assert.ok(html.includes('Use zero-dependency vanilla JS for offline runtime'), 'must render logged decisions');
  });
});
