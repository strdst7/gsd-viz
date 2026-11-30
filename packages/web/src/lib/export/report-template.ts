/**
 * Standalone Report HTML Template Compiler
 *
 * Requirements:
 * - EXPO-02: Inline all theme tokens, CSS, SVG icons, and zero-dependency DOM scripts
 * - EXPO-04: Secure snapshot embedding
 * - Zero external CDN links or font dependencies (file:/// ready)
 * - Executive summary print mode (@media print)
 */

import { type AppTheme, type ThemeGeometryType, THEMES, getThemeGeometry } from '../../components/theme/theme-types.ts';
import { sanitizeSnapshotJson } from './report-sanitizer.ts';
import { getOfflineRuntimeScript } from './offline-runtime.ts';
import type { ProjectSnapshot } from '@gsd-viz/shared';

export interface ReportTemplateOptions {
  snapshot: ProjectSnapshot;
  telemetryData?: unknown;
  theme?: AppTheme;
  customTitle?: string;
  generatedAt?: string;
}

export function compileReportHtml(options: ReportTemplateOptions): string {
  const {
    snapshot,
    telemetryData,
    theme = 'obsidian',
    customTitle,
    generatedAt = new Date().toISOString(),
  } = options;

  const currentThemeDef = THEMES.find((t) => t.id === theme) || THEMES[0];
  const geometry: ThemeGeometryType = getThemeGeometry(theme);
  const milestone =
    snapshot.state?.milestone ||
    snapshot.state?.milestone_name ||
    (snapshot.milestones && snapshot.milestones[0]?.name) ||
    'milestone';
  const title = customTitle || `GSD-Viz Report: ${milestone}`;

  const sanitizedSnapshot = sanitizeSnapshotJson(snapshot);
  const sanitizedTelemetry = telemetryData ? sanitizeSnapshotJson(telemetryData) : 'null';

  return `<!DOCTYPE html>
<html lang="en" data-theme="${theme}" data-geometry="${geometry}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <style>
    /* Reset & Base System */
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    :root {
      --bg-canvas: ${currentThemeDef.previewColor || '#0b0d13'};
      --bg-surface: ${currentThemeDef.surfaceColor || '#161a23'};
      --bg-muted: #1f2430;
      --border-subtle: #2d3342;
      --text-primary: #f3f4f6;
      --text-muted: #9ca3af;
      --accent-primary: ${currentThemeDef.accentColor || '#10b981'};
      --accent-glow: rgba(16, 185, 129, 0.25);
      --font-system: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    [data-geometry="chamfered"] {
      --clip-chamfer: polygon(0 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%);
      --radius: 0px;
    }
    [data-geometry="standard"] {
      --clip-chamfer: none;
      --radius: 8px;
    }
    [data-geometry="tactile"] {
      --clip-chamfer: none;
      --radius: 4px;
    }
    [data-geometry="crt"], [data-geometry="cyberpunk"] {
      --clip-chamfer: polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%);
      --radius: 2px;
    }

    body {
      background-color: var(--bg-canvas);
      color: var(--text-primary);
      font-family: var(--font-system);
      font-size: 14px;
      line-height: 1.5;
      overflow-x: hidden;
      min-height: 100vh;
    }

    /* Layout Header */
    .report-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 24px;
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-subtle);
      position: sticky;
      top: 0;
      z-index: 40;
    }
    .brand-section {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-logo {
      width: 28px;
      height: 28px;
      fill: var(--accent-primary);
    }
    .report-title-group h1 {
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .report-meta {
      font-size: 12px;
      color: var(--text-muted);
      font-family: var(--font-mono);
      display: flex;
      gap: 16px;
    }

    /* Action Toolbar */
    .toolbar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: var(--radius, 6px);
      clip-path: var(--clip-chamfer, none);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid var(--border-subtle);
      background: var(--bg-muted);
      color: var(--text-primary);
      transition: all 0.15s ease;
      text-decoration: none;
    }
    .btn:hover {
      background: var(--border-subtle);
      border-color: var(--accent-primary);
    }
    .btn-primary {
      background: var(--accent-primary);
      color: #000;
      border-color: var(--accent-primary);
    }
    .btn-primary:hover {
      opacity: 0.9;
    }

    /* Metric Cards Summary */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      padding: 24px;
    }
    .metric-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius, 6px);
      clip-path: var(--clip-chamfer, none);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .metric-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      font-weight: 600;
    }
    .metric-value {
      font-size: 24px;
      font-weight: 700;
      font-family: var(--font-mono);
      color: var(--accent-primary);
    }

    /* Topology Canvas & Container */
    .viewport-container {
      display: flex;
      position: relative;
      height: calc(100vh - 180px);
      overflow: hidden;
      border-top: 1px solid var(--border-subtle);
    }
    .graph-viewport {
      flex: 1;
      overflow: auto;
      background: radial-gradient(circle at 50% 50%, var(--bg-surface) 0%, var(--bg-canvas) 100%);
      position: relative;
      padding: 40px;
    }
    .topology-canvas {
      position: relative;
      min-width: 1200px;
      min-height: 800px;
    }

    /* Node Cards */
    .phase-node {
      position: absolute;
      width: 260px;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius, 6px);
      clip-path: var(--clip-chamfer, none);
      padding: 12px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .phase-node:hover {
      border-color: var(--accent-primary);
      transform: translateY(-2px);
    }
    .phase-node.selected {
      border-color: var(--accent-primary);
      box-shadow: 0 0 12px var(--accent-glow);
    }
    .node-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
    }
    .node-badge {
      font-size: 10px;
      font-family: var(--font-mono);
      padding: 2px 6px;
      border-radius: 4px;
      background: var(--bg-muted);
      color: var(--accent-primary);
      font-weight: 600;
    }
    .status-badge {
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .status-complete, .status-completed { background: #064e3b; color: #34d399; }
    .status-in_progress, .status-in-progress { background: #78350f; color: #fbbf24; }
    .status-pending, .status-planned { background: #1f2937; color: #9ca3af; }
    .status-blocked { background: #7f1d1d; color: #f87171; }

    .node-title {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 8px;
      line-height: 1.3;
    }
    .node-progress-bar {
      height: 4px;
      background: var(--bg-muted);
      border-radius: 2px;
      overflow: hidden;
    }
    .node-progress-fill {
      height: 100%;
      background: var(--accent-primary);
    }

    /* Edge SVG Overlay */
    .edge-svg-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1;
    }
    .edge-path {
      stroke: var(--border-subtle);
      stroke-width: 2px;
      fill: none;
      transition: stroke 0.15s ease;
    }

    /* Detail Drawer */
    .detail-drawer {
      width: 420px;
      background: var(--bg-surface);
      border-left: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      z-index: 30;
      transition: transform 0.2s ease;
      transform: translateX(100%);
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      box-shadow: -4px 0 24px rgba(0,0,0,0.5);
    }
    .detail-drawer.open {
      transform: translateX(0);
    }
    .drawer-header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .drawer-title {
      font-size: 15px;
      font-weight: 700;
    }
    .drawer-close {
      background: none;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 18px;
      line-height: 1;
    }
    .drawer-content {
      padding: 20px;
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .drawer-section-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      margin-bottom: 6px;
    }
    .plan-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .plan-item {
      padding: 10px;
      background: var(--bg-muted);
      border-radius: 4px;
      border: 1px solid var(--border-subtle);
    }
    .plan-item-title {
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 4px;
    }

    /* Executive Print Mode Styles (EXPO-03, EXPO-05, D-03) */
    @page {
      margin: 1.5cm;
      size: auto;
    }
    @media print {
      *, *:before, *:after {
        box-shadow: none !important;
        text-shadow: none !important;
      }
      body {
        background: #fff !important;
        color: #111 !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
      }
      .report-header, .toolbar-actions, .viewport-container, .detail-drawer, .zoom-controls {
        display: none !important;
      }
      .print-executive-summary {
        display: block !important;
        padding: 0;
        margin: 0;
      }
      .print-title {
        font-size: 26px;
        font-weight: 800;
        margin-bottom: 6px;
        border-bottom: 3px solid #111;
        padding-bottom: 8px;
        letter-spacing: -0.02em;
      }
      .print-meta {
        font-size: 12px;
        color: #555;
        margin-bottom: 20px;
      }
      .print-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 12px;
        margin: 20px 0;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .print-box {
        border: 1px solid #333;
        padding: 12px;
        background: #fafafa;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .print-box strong {
        display: block;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #444;
        margin-bottom: 4px;
      }
      .print-box-value {
        font-size: 18px;
        font-weight: 800;
        color: #000;
      }
      .print-section-header {
        font-size: 16px;
        font-weight: 700;
        margin: 24px 0 10px 0;
        border-bottom: 1.5px solid #222;
        padding-bottom: 4px;
        page-break-after: avoid;
        break-after: avoid;
      }
      .print-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 10px;
        page-break-inside: auto;
      }
      .print-table tr {
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .print-table th, .print-table td {
        border: 1px solid #ccc;
        padding: 8px 10px;
        text-align: left;
        font-size: 11px;
      }
      .print-table th {
        background-color: #f0f0f0;
        font-weight: 700;
        text-transform: uppercase;
        font-size: 10px;
        letter-spacing: 0.04em;
      }
      .print-table td.status-col {
        font-weight: 600;
        text-transform: uppercase;
        font-size: 10px;
      }
      .print-decisions-list {
        margin: 12px 0;
        padding-left: 20px;
        font-size: 12px;
        line-height: 1.5;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .print-decisions-list li {
        margin-bottom: 6px;
      }
    }
    .print-executive-summary {
      display: none;
    }
  </style>
</head>
<body>
  <!-- Interactive View Header -->
  <header class="report-header">
    <div class="brand-section">
      <svg class="brand-logo" viewBox="0 0 512 512">
        <path d="M64 64 L256 192 L448 64 L448 448 L64 448 Z" />
      </svg>
      <div class="report-title-group">
        <h1>${escapeHtml(title)}</h1>
        <div class="report-meta">
          <span>Milestone: ${escapeHtml(milestone)}</span>
          <span>Generated: ${escapeHtml(generatedAt.slice(0, 10))}</span>
        </div>
      </div>
    </div>
    <div class="toolbar-actions">
      <div class="zoom-controls">
        <button class="btn" id="zoom-in" onclick="zoomIn()" title="Zoom In (+)">+</button>
        <button class="btn" id="zoom-out" onclick="zoomOut()" title="Zoom Out (-)">−</button>
        <button class="btn" id="zoom-reset" onclick="resetZoom()" title="Reset Zoom">100%</button>
      </div>
      <button class="btn" onclick="window.print()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 6 2 18 2 18 9"></polyline>
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
          <rect x="6" y="14" width="12" height="8"></rect>
        </svg>
        Executive Print
      </button>
      <button class="btn" onclick="resetView()">Reset View</button>
    </div>
  </header>

  <!-- Metric Badges Overview -->
  <section class="metrics-grid" id="metrics-summary">
    <!-- Rendered dynamically by script -->
  </section>

  <!-- Main Topology Viewport -->
  <div class="viewport-container">
    <main class="graph-viewport" id="viewport">
      <div class="topology-canvas" id="canvas">
        <svg class="edge-svg-layer" id="edges-layer"></svg>
        <div id="nodes-container"></div>
      </div>
    </main>

    <!-- Phase Detail Drawer -->
    <aside class="detail-drawer" id="drawer">
      <div class="drawer-header">
        <span class="drawer-title" id="drawer-title">Phase Details</span>
        <button class="drawer-close" onclick="closeDrawer()">✕</button>
      </div>
      <div class="drawer-content" id="drawer-body">
        <!-- Injected on click -->
      </div>
    </aside>
  </div>

  <!-- Executive Summary Print Container (EXPO-03, EXPO-05, D-03) -->
  <div class="print-executive-summary" id="print-summary">
    <div class="print-title">${escapeHtml(title)}</div>
    <div class="print-meta">
      Milestone: <strong>${escapeHtml(milestone)}</strong> |
      Generated: <strong>${escapeHtml(generatedAt)}</strong> |
      Platform: <strong>GSD-Viz Standalone Exporter</strong>
    </div>

    <div class="print-section-header">Executive Briefing & Key Performance Indicators</div>
    <div class="print-grid" id="print-metrics"></div>

    <div class="print-section-header">Phase Status & Requirement Traceability</div>
    <table class="print-table" id="print-phases-table">
      <thead>
        <tr>
          <th style="width: 60px;">Phase</th>
          <th>Name / Objective</th>
          <th style="width: 100px;">Status</th>
          <th style="width: 60px;">Plans</th>
          <th style="width: 60px;">Tasks</th>
          <th>Requirements</th>
        </tr>
      </thead>
      <tbody></tbody>
    </table>

    <div class="print-section-header">Strategic Decisions & Architectural Log</div>
    <ul class="print-decisions-list" id="print-decisions">
      ${(snapshot.state?.decisions || []).length > 0
        ? (snapshot.state?.decisions || []).map(d => `<li>${escapeHtml(d)}</li>`).join('')
        : '<li>No decisions recorded for active milestone.</li>'}
    </ul>
  </div>

  <!-- Embedded Safe Data Blobs (EXPO-04, T-48-01) -->
  <script id="gsd-snapshot-data" type="application/json">${sanitizedSnapshot}</script>
  <script id="gsd-telemetry-data" type="application/json">${sanitizedTelemetry}</script>

  <!-- Offline Standalone Runtime Engine (EXPO-03, T-48-04, T-48-05) -->
  <script>
${getOfflineRuntimeScript()}
  </script>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
