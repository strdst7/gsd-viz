import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Header } from '../src/components/layout/Header.tsx';
import { CommandPalette } from '../src/components/palette/CommandPalette.tsx';
import { useProjectStore } from '../src/store/project-store.ts';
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
  requirements: [],
  state: {
    activePhase: '48',
    activePlan: '48-02',
    milestone: 'v2.1',
    milestone_name: 'v2.1 Report Exporter',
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
      name: 'Standalone Interactive Single-File Report Exporter',
      slug: '48-standalone-interactive-single-file-report-exporter',
      status: 'in-progress',
      goal: 'Offline interactive single-file HTML report exporter.',
      requirements: ['EXPO-01', 'EXPO-03', 'EXPO-05'],
      plans: [
        {
          id: '48-02',
          phase: '48',
          plan: '02',
          wave: 2,
          depends_on: ['48-01'],
          requirements: ['EXPO-01', 'EXPO-03', 'EXPO-05'],
          files_modified: [],
          status: 'in-progress',
          tasks: [],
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
