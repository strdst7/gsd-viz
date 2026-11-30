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
  const milestone = snapshot.milestone || 'milestone';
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
    .status-complete { background: #064e3b; color: #34d399; }
    .status-in_progress { background: #78350f; color: #fbbf24; }
    .status-pending { background: #1f2937; color: #9ca3af; }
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

    /* Executive Print Mode Styles (EXPO-03, D-03) */
    @media print {
      body {
        background: #fff !important;
        color: #000 !important;
      }
      .report-header, .toolbar-actions, .viewport-container, .detail-drawer {
        display: none !important;
      }
      .print-executive-summary {
        display: block !important;
        padding: 24px;
      }
      .print-title {
        font-size: 24px;
        font-weight: 800;
        margin-bottom: 8px;
        border-bottom: 2px solid #000;
        padding-bottom: 8px;
      }
      .print-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
        margin: 20px 0;
      }
      .print-box {
        border: 1px solid #ccc;
        padding: 12px;
      }
      .print-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 20px;
      }
      .print-table th, .print-table td {
        border: 1px solid #ddd;
        padding: 8px 12px;
        text-align: left;
        font-size: 12px;
      }
      .print-table th {
        background-color: #f5f5f5;
        font-weight: 700;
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

  <!-- Executive Summary Print Container (EXPO-03, D-03) -->
  <div class="print-executive-summary" id="print-summary">
    <div class="print-title">${escapeHtml(title)}</div>
    <p>Milestone: <strong>${escapeHtml(milestone)}</strong> | Generated: <strong>${escapeHtml(generatedAt)}</strong></p>
    <div class="print-grid" id="print-metrics"></div>
    <h3>Phase Status & Deliverables</h3>
    <table class="print-table" id="print-phases-table">
      <thead>
        <tr>
          <th>Phase</th>
          <th>Name</th>
          <th>Status</th>
          <th>Plans</th>
          <th>Tasks</th>
        </tr>
      </thead>
      <tbody></tbody>
    </table>
  </div>

  <!-- Embedded Safe Data Blobs (EXPO-04, T-48-01) -->
  <script id="gsd-snapshot-data" type="application/json">${sanitizedSnapshot}</script>
  <script id="gsd-telemetry-data" type="application/json">${sanitizedTelemetry}</script>

  <!-- Offline Standalone Runtime Engine -->
  <script>
    (function() {
      const snapshot = JSON.parse(document.getElementById('gsd-snapshot-data').textContent || '{}');
      const telemetry = JSON.parse(document.getElementById('gsd-telemetry-data').textContent || 'null');

      const phases = snapshot.phases || [];
      let selectedPhaseId = null;

      // 1. Render Metrics Cards
      const metricsSummary = document.getElementById('metrics-summary');
      const totalPhases = phases.length;
      const completedPhases = phases.filter(p => p.status === 'complete').length;
      const totalPlans = phases.reduce((acc, p) => acc + (p.plans ? p.plans.length : 0), 0);
      const percentComplete = totalPhases > 0 ? Math.round((completedPhases / totalPhases) * 100) : 0;

      const metrics = [
        { label: 'Phases Completed', value: completedPhases + ' / ' + totalPhases },
        { label: 'Completion Rate', value: percentComplete + '%' },
        { label: 'Total Plans', value: totalPlans },
        { label: 'Milestone', value: snapshot.milestone || 'N/A' }
      ];

      metricsSummary.innerHTML = metrics.map(m => \`
        <div class="metric-card">
          <span class="metric-label">\${m.label}</span>
          <span class="metric-value">\${m.value}</span>
        </div>
      \`).join('');

      // Populate Print Summary
      const printMetrics = document.getElementById('print-metrics');
      if (printMetrics) {
        printMetrics.innerHTML = metrics.map(m => \`
          <div class="print-box">
            <strong>\${m.label}</strong>: \${m.value}
          </div>
        \`).join('');
      }

      const printTableBody = document.querySelector('#print-phases-table tbody');
      if (printTableBody) {
        printTableBody.innerHTML = phases.map(p => {
          const planCount = p.plans ? p.plans.length : 0;
          let taskCount = 0;
          if (p.plans) {
            p.plans.forEach(pl => { if (pl.tasks) taskCount += pl.tasks.length; });
          }
          return \`
            <tr>
              <td>\${p.id || p.number}</td>
              <td>\${p.name || ''}</td>
              <td>\${p.status || 'pending'}</td>
              <td>\${planCount}</td>
              <td>\${taskCount}</td>
            </tr>
          \`;
        }).join('');
      }

      // 2. Compute Layout & Position Nodes
      const container = document.getElementById('nodes-container');
      const edgesLayer = document.getElementById('edges-layer');
      const nodeCoords = {};

      const COL_WIDTH = 320;
      const ROW_HEIGHT = 160;
      const START_X = 60;
      const START_Y = 60;

      phases.forEach((p, idx) => {
        // Simple wave/grid layout
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const x = START_X + col * COL_WIDTH;
        const y = START_Y + row * ROW_HEIGHT;
        nodeCoords[p.id] = { x, y };

        const node = document.createElement('div');
        node.className = 'phase-node';
        node.id = 'node-' + p.id;
        node.style.left = x + 'px';
        node.style.top = y + 'px';

        const planCount = p.plans ? p.plans.length : 0;
        let completedPlans = 0;
        if (p.plans) {
          completedPlans = p.plans.filter(pl => pl.status === 'complete').length;
        }
        const progress = planCount > 0 ? (completedPlans / planCount) * 100 : (p.status === 'complete' ? 100 : 0);

        node.innerHTML = \`
          <div class="node-header">
            <span class="node-badge">PHASE \${p.id || p.number}</span>
            <span class="status-badge status-\${p.status || 'pending'}">\${p.status || 'pending'}</span>
          </div>
          <div class="node-title">\${p.name || 'Untitled Phase'}</div>
          <div class="node-progress-bar">
            <div class="node-progress-fill" style="width: \${progress}%"></div>
          </div>
        \`;

        node.onclick = () => selectPhase(p.id);
        container.appendChild(node);
      });

      // 3. Render Directed Edges
      let svgEdges = '';
      phases.forEach(p => {
        if (p.dependsOn && Array.isArray(p.dependsOn)) {
          p.dependsOn.forEach(depId => {
            const src = nodeCoords[depId];
            const dst = nodeCoords[p.id];
            if (src && dst) {
              const x1 = src.x + 260;
              const y1 = src.y + 40;
              const x2 = dst.x;
              const y2 = dst.y + 40;
              const mx = (x1 + x2) / 2;
              svgEdges += \`<path class="edge-path" d="M \${x1} \${y1} C \${mx} \${y1}, \${mx} \${y2}, \${x2} \${y2}" />\`;
            }
          });
        }
      });
      edgesLayer.innerHTML = svgEdges;

      // 4. Detail Drawer Logic
      window.selectPhase = function(phaseId) {
        selectedPhaseId = phaseId;
        const p = phases.find(item => item.id === phaseId);
        if (!p) return;

        document.querySelectorAll('.phase-node').forEach(el => el.classList.remove('selected'));
        const activeNode = document.getElementById('node-' + phaseId);
        if (activeNode) activeNode.classList.add('selected');

        const drawer = document.getElementById('drawer');
        const drawerTitle = document.getElementById('drawer-title');
        const drawerBody = document.getElementById('drawer-body');

        drawerTitle.textContent = (p.id ? 'Phase ' + p.id + ': ' : '') + (p.name || 'Details');

        const plans = p.plans || [];
        const plansHtml = plans.map(pl => \`
          <div class="plan-item">
            <div class="plan-item-title">\${pl.id || ''} \${pl.name || 'Plan'}</div>
            <div style="font-size: 11px; color: var(--text-muted);">Status: \${pl.status || 'pending'}</div>
          </div>
        \`).join('') || '<div style="color: var(--text-muted); font-size: 12px;">No plans listed.</div>';

        drawerBody.innerHTML = \`
          <div>
            <div class="drawer-section-title">Status</div>
            <span class="status-badge status-\${p.status || 'pending'}">\${p.status || 'pending'}</span>
          </div>
          <div>
            <div class="drawer-section-title">Description</div>
            <div style="font-size: 13px; line-height: 1.4;">\${p.description || 'No description provided.'}</div>
          </div>
          <div>
            <div class="drawer-section-title">Plans (\${plans.length})</div>
            <div class="plan-list">\${plansHtml}</div>
          </div>
        \`;

        drawer.classList.add('open');
      };

      window.closeDrawer = function() {
        document.getElementById('drawer').classList.remove('open');
        document.querySelectorAll('.phase-node').forEach(el => el.classList.remove('selected'));
      };

      window.resetView = function() {
        const vp = document.getElementById('viewport');
        vp.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
        closeDrawer();
      };
    })();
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
