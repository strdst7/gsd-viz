import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { KanbanCard } from './KanbanCard.tsx';
import type { KanbanColumnDefinition, KanbanItem } from './types.ts';

export interface KanbanColumnProps {
  column: KanbanColumnDefinition;
  items: KanbanItem[];
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({ column, items }) => {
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
        flex flex-col w-80 shrink-0 bg-slate-950/60 rounded-2xl border 
        transition-colors duration-200 overflow-hidden
        ${isOver ? 'border-cyan-500/80 bg-slate-900/50 ring-1 ring-cyan-500/30' : 'border-slate-800/80'}
      `}
    >
      {/* Sticky Column Header */}
      <div className="sticky top-0 z-10 bg-slate-900/90 backdrop-blur-md px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full border ${column.color.split(' ')[0]} bg-current`} />
          <h3 className="font-semibold text-sm text-slate-200">
            {column.title}
          </h3>
          {column.badge && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
              {column.badge}
            </span>
          )}
        </div>

        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-medium">
          {items.length}
        </span>
      </div>

      {/* Sortable Cards Container */}
      <div className="flex-1 p-3 overflow-y-auto space-y-3 min-h-[300px]">
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          {items.map((item) => (
            <KanbanCard key={item.id} item={item} />
          ))}
        </SortableContext>

        {items.length === 0 && (
          <div className="h-32 rounded-xl border border-dashed border-slate-800 flex flex-col items-center justify-center text-xs text-slate-500">
            <span>No plans in this lane</span>
            <span className="text-[10px] text-slate-600 mt-1">Drag cards here to update</span>
          </div>
        )}
      </div>
    </div>
  );
};
