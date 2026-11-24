import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { KanbanCard } from './KanbanCard.tsx';
import type { KanbanColumnDefinition, KanbanItem } from './types.ts';
import { useProjectStore } from '../../../store/project-store.ts';

export interface KanbanColumnProps {
  column: KanbanColumnDefinition;
  items: KanbanItem[];
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({ column, items }) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: 'KanbanColumn',
      column,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        flex flex-col w-80 shrink-0 transition-colors duration-200 overflow-hidden
        ${
          isWipeout
            ? `bg-white border-2 border-black ${isOver ? 'ring-2 ring-[#ff001e]' : ''}`
            : `bg-slate-950/60 rounded-2xl border ${
                isOver
                  ? 'border-cyan-500/80 bg-slate-900/50 ring-1 ring-cyan-500/30'
                  : 'border-slate-800/80'
              }`
        }
      `}
    >
      {/* Sticky Column Header */}
      <div
        className={`sticky top-0 z-10 px-4 py-3 border-b flex items-center justify-between ${
          isWipeout
            ? 'bg-neutral-100 border-black'
            : 'bg-slate-900/90 backdrop-blur-md border-slate-800/80'
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 ${isWipeout ? 'border border-black' : 'rounded-full border'} ${
              column.color.split(' ')[0]
            } bg-current`}
          />
          <h3
            className={`font-semibold text-sm ${
              isWipeout ? 'font-condensed font-black text-black uppercase tracking-wide' : 'text-slate-200'
            }`}
          >
            {column.title}
          </h3>
          {column.badge && (
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 border ${
                isWipeout
                  ? 'bg-black text-white border-black font-bold'
                  : 'rounded bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              {column.badge}
            </span>
          )}
        </div>

        <span
          className={`text-xs font-mono px-2 py-0.5 font-medium ${
            isWipeout
              ? 'bg-black text-white font-bold'
              : 'rounded-full bg-slate-800 text-slate-400'
          }`}
        >
          {items.length}
        </span>
      </div>

      {/* Sortable Cards Container */}
      <div
        className={`flex-1 p-3 overflow-y-auto space-y-3 min-h-[300px] ${
          isWipeout ? 'bg-[#f7f9fb]' : ''
        }`}
      >
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          {items.map((item) => (
            <KanbanCard key={item.id} item={item} />
          ))}
        </SortableContext>

        {items.length === 0 && (
          <div
            className={`flex flex-col items-center justify-center h-48 border border-dashed text-xs text-center p-4 ${
              isWipeout
                ? 'border-neutral-300 text-neutral-400 font-mono-tech uppercase'
                : 'rounded-xl border-slate-800 text-slate-600'
            }`}
          >
            <p>No plans in this column</p>
            <p className="text-[10px] mt-1 opacity-70">
              Drag plans here to update state
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
