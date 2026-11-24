import React, { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  closestCorners,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { RotateCcw, SlidersHorizontal, CheckSquare, Layers, Activity } from 'lucide-react';
import { useProjectStore } from '../../../store/project-store.ts';
import { KanbanColumn } from './KanbanColumn.tsx';
import { KanbanCard } from './KanbanCard.tsx';
import {
  type KanbanGroupingMode,
  type KanbanItem,
  getColumnsForGrouping,
  groupPlansIntoColumns,
} from './types.ts';
import type { Status } from '@gsd-viz/shared';

export interface KanbanBoardProps {
  className?: string;
}

// Subtle audio feedback using Web Audio API oscillator
function playDropFeedback() {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  } catch {
    // Ignore audio errors if audio context blocked or unsupported
  }
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ className = '' }) => {
  const [groupingMode, setGroupingMode] = useState<KanbanGroupingMode>('phase-status');
  const [activeItem, setActiveItem] = useState<KanbanItem | null>(null);

  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectedPhaseId = useProjectStore((s) => s.selectedPhaseId);
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);
  const setSimulatedPlanStatus = useProjectStore((s) => s.setSimulatedPlanStatus);
  const resetSimulatedStatuses = useProjectStore((s) => s.resetSimulatedStatuses);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Find active phase
  const activePhase = projectSnapshot?.phases.find(
    (p) =>
      p.slug === selectedPhaseId ||
      String(p.number) === String(selectedPhaseId) ||
      p.name === selectedPhaseId
  ) || projectSnapshot?.phases[0];

  const plans = activePhase?.plans || [];
  const phaseSlug = activePhase?.slug || 'phase';

  const columns = getColumnsForGrouping(groupingMode, plans);
  const groupedItems = groupPlansIntoColumns(
    groupingMode,
    plans,
    phaseSlug,
    simulatedPlanStatuses
  );

  const hasSimulatedChanges = Object.keys(simulatedPlanStatuses).length > 0;
  const totalItemsCount = plans.length;

  const handleDragStart = (event: DragStartEvent) => {
    const itemData = event.active.data.current?.item as KanbanItem | undefined;
    if (itemData) {
      setActiveItem(itemData);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveItem(null);

    if (!over) return;

    const activeId = String(active.id);
    let targetColId: string | null = null;

    // Check if dropped directly over a column
    if (columns.some((c) => c.id === over.id)) {
      targetColId = String(over.id);
    } else {
      // Find which column contains the item dropped over
      for (const [colId, items] of Object.entries(groupedItems)) {
        if (items.some((item) => item.id === over.id)) {
          targetColId = colId;
          break;
        }
      }
    }

    if (!targetColId) return;

    // When in 'phase-status' mode, dragging between columns simulates state transition
    if (groupingMode === 'phase-status') {
      const validStatuses: Status[] = ['planned', 'in-progress', 'blocked', 'completed'];
      if (validStatuses.includes(targetColId as Status)) {
        setSimulatedPlanStatus(activeId, targetColId as Status);
        playDropFeedback();
      }
    }
  };

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  return (
    <div
      className={`flex flex-col h-full ${
        isWipeout
          ? 'bg-[#f7f9fb] text-[#111]'
          : 'bg-[var(--bg-canvas)] text-[var(--text-primary)]'
      } ${className}`}
    >
      {/* Kanban Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b ${
          isWipeout
            ? 'border-2 border-black bg-white shadow-sm'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-sm'
        }`}
      >
        {/* Left: Grouping Switcher */}
        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-medium flex items-center gap-1.5 mr-1 ${
              isWipeout ? 'font-mono-tech text-neutral-600 font-bold' : 'text-slate-400'
            }`}
          >
            <SlidersHorizontal className={`w-3.5 h-3.5 ${isWipeout ? 'text-[#ff001e]' : 'text-cyan-400'}`} />
            Grouping:
          </span>

          <div
            className={`inline-flex rounded-lg p-0.5 border ${
              isWipeout
                ? 'bg-neutral-100 border-black rounded-none'
                : 'bg-slate-800/80 border-slate-700/60'
            }`}
          >
            <button
              type="button"
              onClick={() => setGroupingMode('phase-status')}
              className={`
                flex items-center gap-1.5 px-3 py-1 text-xs font-medium transition-all cursor-pointer
                ${
                  groupingMode === 'phase-status'
                    ? isWipeout
                      ? 'bg-black text-white font-bold rounded-none'
                      : 'bg-cyan-500 text-slate-950 shadow-sm font-semibold rounded-md'
                    : isWipeout
                    ? 'text-neutral-700 hover:text-black font-mono-tech'
                    : 'text-slate-400 hover:text-slate-200 rounded-md'
                }
              `}
            >
              <Activity className="w-3.5 h-3.5" />
              Phase Status
            </button>

            <button
              type="button"
              onClick={() => setGroupingMode('wave')}
              className={`
                flex items-center gap-1.5 px-3 py-1 text-xs font-medium transition-all cursor-pointer
                ${
                  groupingMode === 'wave'
                    ? isWipeout
                      ? 'bg-black text-white font-bold rounded-none'
                      : 'bg-cyan-500 text-slate-950 shadow-sm font-semibold rounded-md'
                    : isWipeout
                    ? 'text-neutral-700 hover:text-black font-mono-tech'
                    : 'text-slate-400 hover:text-slate-200 rounded-md'
                }
              `}
            >
              <Layers className="w-3.5 h-3.5" />
              Plan Wave
            </button>

            <button
              type="button"
              onClick={() => setGroupingMode('task-lifecycle')}
              className={`
                flex items-center gap-1.5 px-3 py-1 text-xs font-medium transition-all cursor-pointer
                ${
                  groupingMode === 'task-lifecycle'
                    ? isWipeout
                      ? 'bg-black text-white font-bold rounded-none'
                      : 'bg-cyan-500 text-slate-950 shadow-sm font-semibold rounded-md'
                    : isWipeout
                    ? 'text-neutral-700 hover:text-black font-mono-tech'
                    : 'text-slate-400 hover:text-slate-200 rounded-md'
                }
              `}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Task Lifecycle
            </button>
          </div>
        </div>

        {/* Right: Counters & Simulation controls */}
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 text-xs font-mono ${
              isWipeout ? 'text-black font-bold font-mono-tech' : 'text-slate-400'
            }`}
          >
            <span>{totalItemsCount} plans</span>
            {hasSimulatedChanges && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] ${
                  isWipeout
                    ? 'bg-amber-100 text-amber-800 border border-amber-300 font-bold'
                    : 'bg-amber-950/60 text-amber-400 border border-amber-800/50'
                }`}
              >
                {Object.keys(simulatedPlanStatuses).length} simulated
              </span>
            )}
          </div>

          {hasSimulatedChanges && (
            <button
              type="button"
              onClick={resetSimulatedStatuses}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                isWipeout
                  ? 'bg-red-50 text-[#ff001e] border-2 border-[#ff001e] font-bold font-mono-tech rounded-none hover:bg-[#ff001e] hover:text-white'
                  : 'text-amber-400 hover:text-amber-300 bg-amber-950/40 hover:bg-amber-900/40 border border-amber-800/50'
              }`}
              title="Reset in-memory simulated status overrides"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Simulation
            </button>
          )}
        </div>
      </div>

      {/* Kanban Columns Canvas */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex items-start gap-4 h-full pb-4">
            {columns.map((col) => (
              <KanbanColumn
                key={col.id}
                column={col}
                items={groupedItems[col.id] || []}
              />
            ))}
          </div>

          <DragOverlay>
            {activeItem ? <KanbanCard item={activeItem} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
};
