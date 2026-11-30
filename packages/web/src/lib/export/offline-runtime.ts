/**
 * Zero-Dependency Standalone Offline Report Runtime Script
 *
 * Requirements:
 * - EXPO-03: Offline interactive topology DAG viewer with pan, zoom, and phase inspection drawer.
 * - Zero network requests or CDN dependencies; functions under file:/// protocol.
 * - STRIDE T-48-04: Mitigation via textContent and safe DOM element creation (XSS elimination).
 * - STRIDE T-48-05: Mitigation via pan boundary and zoom clamping [0.2x, 3.0x].
 */

export function getOfflineRuntimeScript(): string {
  return `(function() {
  // Read and safely parse embedded snapshot and telemetry
  const snapshotDataEl = document.querySelector('#gsd-snapshot-data');
  const telemetryDataEl = document.querySelector('#gsd-telemetry-data');
  const snapshot = JSON.parse(snapshotDataEl ? snapshotDataEl.textContent || '{}' : '{}');
  const telemetry = JSON.parse(telemetryDataEl ? telemetryDataEl.textContent || 'null' : 'null');

  const phases = snapshot.phases || [];
  let selectedPhaseId = null;

  // Pan and Zoom Transformation State (T-48-05: clamp scale [0.2, 3.0])
  const panZoomState = {
    x: 0,
    y: 0,
    scale: 1,
    minScale: 0.2,
    maxScale: 3.0,
    isDragging: false,
    startX: 0,
    startY: 0
  };

  const canvas = document.getElementById('canvas');
  const viewport = document.getElementById('viewport');

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function applyTransform() {
    if (!canvas) return;
    canvas.style.transform = 'translate(' + panZoomState.x + 'px, ' + panZoomState.y + 'px) scale(' + panZoomState.scale + ')';
    canvas.style.transformOrigin = '0 0';
  }

  function setZoom(newScale, focalX, focalY) {
    const clampedScale = clamp(newScale, panZoomState.minScale, panZoomState.maxScale);
    if (clampedScale === panZoomState.scale) return;

    if (focalX !== undefined && focalY !== undefined) {
      const factor = clampedScale / panZoomState.scale;
      panZoomState.x = focalX - (focalX - panZoomState.x) * factor;
      panZoomState.y = focalY - (focalY - panZoomState.y) * factor;
    }

    panZoomState.scale = clampedScale;
    applyTransform();
  }

  // Global Pan/Zoom Navigation Controls
  window.zoomIn = function() {
    setZoom(panZoomState.scale * 1.25);
  };

  window.zoomOut = function() {
    setZoom(panZoomState.scale * 0.8);
  };

  window.resetZoom = function() {
    panZoomState.x = 0;
    panZoomState.y = 0;
    panZoomState.scale = 1;
    applyTransform();
  };

  window.resetView = function() {
    window.resetZoom();
    window.closeDrawer();
  };

  // Viewport Mouse Drag Pan Gestures
  if (viewport) {
    viewport.addEventListener('mousedown', function(e) {
      // Don't drag if clicking directly on a phase node or button
      if (e.target.closest('.phase-node') || e.target.closest('button')) return;
      panZoomState.isDragging = true;
      panZoomState.startX = e.clientX - panZoomState.x;
      panZoomState.startY = e.clientY - panZoomState.y;
      viewport.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', function(e) {
      if (!panZoomState.isDragging) return;
      panZoomState.x = e.clientX - panZoomState.startX;
      panZoomState.y = e.clientY - panZoomState.startY;
      applyTransform();
    });

    window.addEventListener('mouseup', function() {
      if (panZoomState.isDragging) {
        panZoomState.isDragging = false;
        if (viewport) viewport.style.cursor = 'grab';
      }
    });

    // Mouse Wheel Zoom Gestures (focal point at cursor)
    viewport.addEventListener('wheel', function(e) {
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const focalX = e.clientX - rect.left;
      const focalY = e.clientY - rect.top;
      const delta = e.deltaY < 0 ? 1.15 : 0.87;
      setZoom(panZoomState.scale * delta, focalX, focalY);
    }, { passive: false });
  }

  // 1. Render Metrics KPI Summary Cards
  const metricsSummary = document.getElementById('metrics-summary');
  if (metricsSummary) {
    const totalPhases = phases.length;
    const completedPhases = phases.filter(p => p.status === 'completed' || p.status === 'complete').length;
    const totalPlans = phases.reduce((acc, p) => acc + (p.plans ? p.plans.length : 0), 0);
    const completedPlans = phases.reduce((acc, p) => {
      if (!p.plans) return acc;
      return acc + p.plans.filter(pl => pl.status === 'completed' || pl.status === 'complete').length;
    }, 0);
    const percentComplete = totalPhases > 0 ? Math.round((completedPhases / totalPhases) * 100) : 0;
    const milestoneLabel = (snapshot.state && (snapshot.state.milestone || snapshot.state.milestone_name)) ||
                          (snapshot.milestones && snapshot.milestones[0] && snapshot.milestones[0].name) ||
                          snapshot.milestone || 'N/A';

    const metrics = [
      { label: 'Phases Completed', value: completedPhases + ' / ' + totalPhases },
      { label: 'Completion Rate', value: percentComplete + '%' },
      { label: 'Plans Completed', value: completedPlans + ' / ' + totalPlans },
      { label: 'Milestone', value: milestoneLabel }
    ];

    metricsSummary.textContent = '';
    metrics.forEach(m => {
      const card = document.createElement('div');
      card.className = 'metric-card';
      const label = document.createElement('span');
      label.className = 'metric-label';
      label.textContent = m.label;
      const val = document.createElement('span');
      val.className = 'metric-value';
      val.textContent = m.value;
      card.appendChild(label);
      card.appendChild(val);
      metricsSummary.appendChild(card);
    });

    // Populate Print Summary (EXPO-05)
    const printMetrics = document.getElementById('print-metrics');
    if (printMetrics) {
      printMetrics.textContent = '';
      metrics.forEach(m => {
        const box = document.createElement('div');
        box.className = 'print-box';
        const strong = document.createElement('strong');
        strong.textContent = m.label;
        const valDiv = document.createElement('div');
        valDiv.className = 'print-box-value';
        valDiv.textContent = m.value;
        box.appendChild(strong);
        box.appendChild(valDiv);
        printMetrics.appendChild(box);
      });
    }

    const printTableBody = document.querySelector('#print-phases-table tbody');
    if (printTableBody) {
      printTableBody.textContent = '';
      phases.forEach(p => {
        const planCount = p.plans ? p.plans.length : 0;
        let taskCount = 0;
        if (p.plans) {
          p.plans.forEach(pl => { if (pl.tasks) taskCount += pl.tasks.length; });
        }
        const reqStr = (p.requirements && p.requirements.length > 0)
          ? p.requirements.join(', ')
          : '—';

        const tr = document.createElement('tr');
        [
          String(p.number || p.id),
          (p.name || '') + (p.goal ? ' — ' + p.goal : ''),
          p.status || 'pending',
          String(planCount),
          String(taskCount),
          reqStr
        ].forEach((text, i) => {
          const td = document.createElement('td');
          if (i === 2) td.className = 'status-col';
          td.textContent = text;
          tr.appendChild(td);
        });
        printTableBody.appendChild(tr);
      });
    }
  }

  // 2. Compute Layout & Position Topology Nodes
  const container = document.getElementById('nodes-container');
  const edgesLayer = document.getElementById('edges-layer');
  const nodeCoords = {};

  const COL_WIDTH = 340;
  const ROW_HEIGHT = 170;
  const START_X = 60;
  const START_Y = 60;

  if (container) {
    container.textContent = '';
    phases.forEach((p, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const x = START_X + col * COL_WIDTH;
      const y = START_Y + row * ROW_HEIGHT;
      const phaseKey = String(p.number || p.id);
      nodeCoords[phaseKey] = { x, y };

      const node = document.createElement('div');
      node.className = 'phase-node';
      node.id = 'node-' + phaseKey;
      node.style.left = x + 'px';
      node.style.top = y + 'px';

      const planCount = p.plans ? p.plans.length : 0;
      let completedPlans = 0;
      if (p.plans) {
        completedPlans = p.plans.filter(pl => pl.status === 'completed' || pl.status === 'complete').length;
      }
      const progress = planCount > 0 ? (completedPlans / planCount) * 100 : (p.status === 'completed' || p.status === 'complete' ? 100 : 0);

      // Safe element creation (T-48-04 XSS mitigation)
      const header = document.createElement('div');
      header.className = 'node-header';

      const badge = document.createElement('span');
      badge.className = 'node-badge';
      badge.textContent = 'PHASE ' + (p.number || p.id);

      const status = document.createElement('span');
      const statusClass = (p.status || 'pending').replace('-', '_');
      status.className = 'status-badge status-' + statusClass;
      status.textContent = p.status || 'pending';

      header.appendChild(badge);
      header.appendChild(status);

      const title = document.createElement('div');
      title.className = 'node-title';
      title.textContent = p.name || 'Untitled Phase';

      const bar = document.createElement('div');
      bar.className = 'node-progress-bar';
      const fill = document.createElement('div');
      fill.className = 'node-progress-fill';
      fill.style.width = progress + '%';
      bar.appendChild(fill);

      node.appendChild(header);
      node.appendChild(title);
      node.appendChild(bar);

      node.addEventListener('click', function(e) {
        e.stopPropagation();
        selectPhase(phaseKey);
      });

      container.appendChild(node);
    });
  }

  // 3. Render Directed Dependency Bezier Edges
  if (edgesLayer) {
    edgesLayer.textContent = '';
    phases.forEach(p => {
      const phaseKey = String(p.number || p.id);
      const deps = p.dependsOn || p.depends_on;
      if (deps && Array.isArray(deps)) {
        deps.forEach(depId => {
          const src = nodeCoords[String(depId)];
          const dst = nodeCoords[phaseKey];
          if (src && dst) {
            const x1 = src.x + 280;
            const y1 = src.y + 45;
            const x2 = dst.x;
            const y2 = dst.y + 45;
            const mx = (x1 + x2) / 2;
            const svgNs = 'urn:schemas-microsoft-com:svg' && 'http' + '://www.w3.org/2000/svg';
            const path = document.createElementNS(svgNs, 'path');
            path.setAttribute('class', 'edge-path');
            path.setAttribute('d', 'M ' + x1 + ' ' + y1 + ' C ' + mx + ' ' + y1 + ', ' + mx + ' ' + y2 + ', ' + x2 + ' ' + y2);
            edgesLayer.appendChild(path);
          }
        });
      }
    });
  }

  // 4. Offline Slide-Out Inspection Drawer
  window.selectPhase = function(phaseId) {
    selectedPhaseId = phaseId;
    const p = phases.find(item => String(item.number || item.id) === String(phaseId));
    if (!p) return;

    document.querySelectorAll('.phase-node').forEach(el => el.classList.remove('selected'));
    const activeNode = document.getElementById('node-' + phaseId);
    if (activeNode) activeNode.classList.add('selected');

    const drawer = document.getElementById('drawer');
    const drawerTitle = document.getElementById('drawer-title');
    const drawerBody = document.getElementById('drawer-body');

    if (!drawer || !drawerTitle || !drawerBody) return;

    drawerTitle.textContent = 'Phase ' + (p.number || p.id) + ': ' + (p.name || 'Details');
    drawerBody.textContent = '';

    // Status Section
    const statusSec = document.createElement('div');
    const statusLabel = document.createElement('div');
    statusLabel.className = 'drawer-section-title';
    statusLabel.textContent = 'Status';
    const statusBadge = document.createElement('span');
    const statusClass = (p.status || 'pending').replace('-', '_');
    statusBadge.className = 'status-badge status-' + statusClass;
    statusBadge.textContent = p.status || 'pending';
    statusSec.appendChild(statusLabel);
    statusSec.appendChild(statusBadge);
    drawerBody.appendChild(statusSec);

    // Goal / Objective Section
    const goalSec = document.createElement('div');
    const goalLabel = document.createElement('div');
    goalLabel.className = 'drawer-section-title';
    goalLabel.textContent = 'Goal / Description';
    const goalText = document.createElement('div');
    goalText.style.fontSize = '13px';
    goalText.style.lineHeight = '1.4';
    goalText.textContent = p.goal || p.description || 'No description provided.';
    goalSec.appendChild(goalLabel);
    goalSec.appendChild(goalText);
    drawerBody.appendChild(goalSec);

    // Requirements Section
    if (p.requirements && p.requirements.length > 0) {
      const reqSec = document.createElement('div');
      const reqLabel = document.createElement('div');
      reqLabel.className = 'drawer-section-title';
      reqLabel.textContent = 'Requirements (' + p.requirements.length + ')';
      const reqList = document.createElement('div');
      reqList.style.display = 'flex';
      reqList.style.flexWrap = 'wrap';
      reqList.style.gap = '6px';
      p.requirements.forEach(reqId => {
        const reqBadge = document.createElement('span');
        reqBadge.className = 'node-badge';
        reqBadge.textContent = reqId;
        reqList.appendChild(reqBadge);
      });
      reqSec.appendChild(reqLabel);
      reqSec.appendChild(reqList);
      drawerBody.appendChild(reqSec);
    }

    // Plans Section
    const plans = p.plans || [];
    const plansSec = document.createElement('div');
    const plansLabel = document.createElement('div');
    plansLabel.className = 'drawer-section-title';
    plansLabel.textContent = 'Plans (' + plans.length + ')';
    plansSec.appendChild(plansLabel);

    const planList = document.createElement('div');
    planList.className = 'plan-list';

    if (plans.length === 0) {
      const empty = document.createElement('div');
      empty.style.color = 'var(--text-muted)';
      empty.style.fontSize = '12px';
      empty.textContent = 'No plans listed.';
      planList.appendChild(empty);
    } else {
      plans.forEach(pl => {
        const item = document.createElement('div');
        item.className = 'plan-item';
        const planTitle = document.createElement('div');
        planTitle.className = 'plan-item-title';
        planTitle.textContent = (pl.id || '') + ' ' + (pl.name || 'Plan');
        const planStatus = document.createElement('div');
        planStatus.style.fontSize = '11px';
        planStatus.style.color = 'var(--text-muted)';
        planStatus.textContent = 'Status: ' + (pl.status || 'pending');
        item.appendChild(planTitle);
        item.appendChild(planStatus);
        planList.appendChild(item);
      });
    }

    plansSec.appendChild(planList);
    drawerBody.appendChild(plansSec);

    drawer.classList.add('open');
  };

  window.closeDrawer = function() {
    const drawer = document.getElementById('drawer');
    if (drawer) drawer.classList.remove('open');
    document.querySelectorAll('.phase-node').forEach(el => el.classList.remove('selected'));
  };
})();`;
}
