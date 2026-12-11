import React, { useMemo, useState } from 'react';
import type { Phase } from '@gsd-viz/shared';
import { calculateCPMSchedule, type CPMNode } from '../cpm.ts';
import { GanttTimelineBar } from './GanttTimelineBar.tsx';
import { Zap, Clock, AlertTriangle, Calendar } from 'lucide-react';

export interface GanttChartProps {
  phase: Phase;
  onSelectPlan?: (planId: string) => void;
  selectedPlanId?: string | null;
}

export const GanttChart: React.FC<GanttChartProps> = ({
  phase,
  onSelectPlan,
  selectedPlanId,
}) => {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Compute CPM schedule for this phase's plans
  const cpmResult = useMemo(() => {
    return calculateCPMSchedule(phase.plans || []);
  }, [phase.plans]);

  // Order plans by early start, then by wave
  const orderedNodes = useMemo(() => {
    const list = Array.from(cpmResult.nodes.values());
    return list.sort((a, b) => {
      if (a.es !== b.es) return a.es - b.es;
      return (a.plan.wave || 1) - (b.plan.wave || 1);
    });
  }, [cpmResult]);

  // Unit pixel scaling for the timeline
  const unitWidth = 90; // 90px per duration unit
  const rowHeight = 72; // row spacing per plan bar
  const headerHeight = 48;

  const totalUnits = Math.max(8, cpmResult.projectDuration + 2);
  const canvasWidth = Math.max(900, totalUnits * unitWidth + 100);
  const canvasHeight = Math.max(350, orderedNodes.length * rowHeight + headerHeight + 50);

  // Index map of node -> row index for positioning SVG connection lines
  const nodeRowIndex = useMemo(() => {
    const map = new Map<string, number>();
    orderedNodes.forEach((node, idx) => {
      map.set(node.id, idx);
    });
    return map;
  }, [orderedNodes]);

  // Helper to compute node bounding coords
  const getNodeCoords = (node: CPMNode, rowIdx: number) => {
    const xStart = node.es * unitWidth;
    const barWidth = Math.max(160, node.duration * unitWidth);
    const xEnd = xStart + barWidth;
    const yCenter = headerHeight + rowIdx * rowHeight + 28; // bar height 56 / 2 = 28
    return { xStart, xEnd, yCenter };
  };

  // Build dependency lines between predecessor and successor
  const dependencyLines = useMemo(() => {
    const lines: Array<{
      id: string;
      from: string;
      to: string;
      path: string;
      isCritical: boolean;
    }> = [];

    for (const node of orderedNodes) {
      const targetRow = nodeRowIndex.get(node.id);
      if (targetRow === undefined) continue;
      const targetCoords = getNodeCoords(node, targetRow);

      for (const predId of node.dependencies) {
        const predNode = cpmResult.nodes.get(predId);
        const sourceRow = nodeRowIndex.get(predId);
        if (!predNode || sourceRow === undefined) continue;

        const sourceCoords = getNodeCoords(predNode, sourceRow);

        const x1 = sourceCoords.xEnd;
        const y1 = sourceCoords.yCenter;
        const x2 = targetCoords.xStart;
        const y2 = targetCoords.yCenter;

        // Bezier control points for smooth curved connector
        const dx = Math.max(40, (x2 - x1) * 0.5);
        const cx1 = x1 + dx;
        const cx2 = x2 - dx;

        const path = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
        const isCriticalLine = node.isCritical && predNode.isCritical;

        lines.push({
          id: `${predId}->${node.id}`,
          from: predId,
          to: node.id,
          path,
          isCritical: isCriticalLine,
        });
      }
    }

    return lines;
  }, [orderedNodes, nodeRowIndex, cpmResult]);

  return (
    <div
      className="flex flex-col h-full rounded-xl border border-[var(--border-subtle)] overflow-hidden shadow-2xl bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Top Metric Bar */}
      <div
        className="flex flex-wrap items-center justify-between px-5 py-3 border-b gap-4 bg-[var(--bg-surface)]/80 backdrop-blur-md border-[var(--border-subtle)]"
      >
        <div className="flex items-center gap-3">
          <div
            className="p-2 rounded-lg border bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--accent-primary)]"
          >
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h2
              className="text-sm font-semibold tracking-wide text-[var(--text-primary)]"
            >
              Critical Path PERT/CPM Schedule
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Phase {phase.number}: {phase.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div
            className="flex items-center gap-1.5 px-3 py-1 rounded-md border bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-primary)]"
          >
            <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span className="text-[var(--text-muted)]">Project Duration:</span>
            <span className="font-bold text-[var(--accent-primary)]">
              {cpmResult.projectDuration} units
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 px-3 py-1 rounded-md border bg-rose-950/40 border-rose-800/50 text-rose-300"
          >
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-rose-200">Critical Path:</span>
            <span className="font-bold">{cpmResult.criticalPath.length} plans</span>
          </div>

          {cpmResult.hasCycle && (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-amber-950/60 border-amber-700 text-amber-300"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              <span>Cycle fallback active</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Gantt Canvas with scrollbars */}
      <div
        className="flex-1 overflow-auto relative p-4 bg-[var(--bg-canvas)]"
      >
        <div
          style={{ width: `${canvasWidth}px`, height: `${canvasHeight}px` }}
          className="relative select-none"
        >
          {/* Timeline Grid Header */}
          <div
            style={{ width: `${canvasWidth}px`, height: `${headerHeight}px` }}
            className="absolute top-0 left-0 border-b flex items-center z-10 bg-[var(--bg-surface)]/80 backdrop-blur-sm border-[var(--border-subtle)]"
          >
            {Array.from({ length: totalUnits }).map((_, unit) => (
              <div
                key={unit}
                style={{ width: `${unitWidth}px` }}
                className="h-full border-r px-2 flex flex-col justify-center text-[10px] font-mono border-[var(--border-subtle)]/60 text-[var(--text-muted)]"
              >
                <span className="font-bold text-[var(--text-primary)]">T+{unit}</span>
                <span className="text-[9px] text-[var(--text-muted)]">Unit {unit + 1}</span>
              </div>
            ))}
          </div>

          {/* Vertical Grid Columns */}
          <div className="absolute top-[48px] bottom-0 left-0 right-0 pointer-events-none flex">
            {Array.from({ length: totalUnits }).map((_, unit) => (
              <div
                key={unit}
                style={{ width: `${unitWidth}px` }}
                className="h-full border-r border-[var(--border-subtle)]/30"
              />
            ))}
          </div>

          {/* SVG Dependency Connection Lines */}
          <svg
            className="absolute top-0 left-0 pointer-events-none z-20"
            style={{ width: `${canvasWidth}px`, height: `${canvasHeight}px` }}
          >
            <defs>
              <marker
                id="arrow-cyan"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#06b6d4" />
              </marker>
              <marker
                id="arrow-rose"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
              </marker>
            </defs>

            {dependencyLines.map((line) => {
              const isHovered =
                hoveredNodeId === line.from || hoveredNodeId === line.to;

              return (
                <path
                  key={line.id}
                  d={line.path}
                  fill="none"
                  stroke={
                    line.isCritical
                      ? '#f43f5e'
                      : isHovered
                      ? '#38bdf8'
                      : '#334155'
                  }
                  strokeWidth={line.isCritical ? 2.5 : isHovered ? 2 : 1.5}
                  strokeDasharray={line.isCritical ? undefined : '4 3'}
                  markerEnd={
                    line.isCritical ? 'url(#arrow-rose)' : 'url(#arrow-cyan)'
                  }
                  className="transition-colors duration-200"
                />
              );
            })}
          </svg>

          {/* Plan Bars */}
          <div className="absolute top-[48px] left-0 right-0 z-30">
            {orderedNodes.map((node, rowIdx) => {
              return (
                <div
                  key={node.id}
                  style={{
                    top: `${rowIdx * rowHeight + 10}px`,
                  }}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className="absolute left-0 right-0 h-14"
                >
                  <GanttTimelineBar
                    node={node}
                    unitWidth={unitWidth}
                    phaseSlug={phase.slug}
                    onSelect={onSelectPlan}
                    isSelected={selectedPlanId === node.id}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
