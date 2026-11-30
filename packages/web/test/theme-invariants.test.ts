import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Theme Invariant Automated Scanner Suite (Phase 42 REQ-THEME-04)', () => {
  const rootDir = path.resolve(import.meta.dirname, '..');

  const filesToCheck = [
    'src/components/layout/Sidebar.tsx',
    'src/components/layout/Header.tsx',
    'src/components/layout/BottomTelemetryBar.tsx',
    'src/components/timeline/TimelineTransportBar.tsx',
    'src/components/drawer/PlanInspectorDrawer.tsx',
    'src/components/drawer/DrawerHeader.tsx',
    'src/components/drawer/MarkdownDrawer.tsx',
    'src/components/drawer/TableOfContents.tsx',
    'src/components/drawer/MarkdownRenderer.tsx',
    'src/components/telemetry/AgentTelemetryDrawer.tsx',
    'src/components/telemetry/TokenSpectrogramCanvas.tsx',
    'src/components/telemetry/AgentWaterfallSwimlane.tsx',
    'src/components/telemetry/SaturationEfficiencyMeter.tsx',
  ];

  it('guarantees zero hardcoded rounded utility classes in shell navigation and inspector components', () => {
    // Matches hardcoded rounded, rounded-sm/md/lg/xl/2xl/3xl, but permits rounded-none (used for chamfer/wipeout overrides)
    // and rounded-full (used for status indicator circular LEDs / pings)
    const forbiddenRadiusPattern = /\brounded-(sm|md|lg|xl|2xl|3xl)\b|\brounded(?!\-full|\-none)\b/g;

    for (const relPath of filesToCheck) {
      const fullPath = path.join(rootDir, relPath);
      const content = fs.readFileSync(fullPath, 'utf8');

      // Strip out comments
      const strippedContent = content.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');

      const matches = strippedContent.match(forbiddenRadiusPattern) || [];

      assert.equal(
        matches.length,
        0,
        `File ${relPath} contains forbidden hardcoded Tailwind radius classes: [${matches.join(', ')}]. Use var(--theme-corner-radius) or morphological primitives instead.`
      );

      // Verify presence of theme token
      assert.ok(
        content.includes('--theme-corner-radius'),
        `File ${relPath} must bind to var(--theme-corner-radius)`
      );
    }
  });

  it('guarantees morphological clipPath bindings exist for active selection states', () => {
    const sidebarPath = path.join(rootDir, 'src/components/layout/Sidebar.tsx');
    const content = fs.readFileSync(sidebarPath, 'utf8');

    assert.ok(
      content.includes('--theme-clip-cut'),
      'Sidebar.tsx must consume var(--theme-clip-cut) for active phase and milestone geometric cuts'
    );
  });
});
