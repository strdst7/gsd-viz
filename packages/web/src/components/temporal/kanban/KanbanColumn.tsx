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
        flex flex-col w-80 shrink-0 transition-colors duration-200 overflow-hidden rounded-2xl border
        ${
          isOver
            ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)]/70 ring-1 ring-[var(--accent-glow)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/40'
        }
      `}
    >
      {/* Sticky Column Header */}
      <div
        className="sticky top-0 z-10 px-4 py-3 border-b flex items-center justify-between bg-[var(--bg-surface)]/90 backdrop-blur-md border-[var(--border-subtle)]"
      >
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full border ${
              column.color.split(' ')[0]
            } bg-current`}
          />
          <h3
            className="font-semibold text-sm text-[var(--text-primary)]"
          >
            {column.title}
          </h3>
          {column.badge && (
            <span
              className="text-[10px] font-mono px-1.5 py-0.5 border rounded bg-[var(--bg-muted)] text-[var(--text-muted)] border-[var(--border-subtle)]"
            >
              {column.badge}
            </span>
          )}
        </div>

        <span
          className="text-xs font-mono px-2 py-0.5 font-medium rounded-full bg-[var(--bg-muted)] text-[var(--text-muted)]"
        >
          {items.length}
        </span>
      </div>

      {/* Sortable Cards Container */}
      <div
        className="flex-1 p-3 overflow-y-auto space-y-3 min-h-[300px]"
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
            className="flex flex-col items-center justify-center h-48 border border-dashed rounded-xl border-[var(--border-subtle)] text-[var(--text-muted)] text-xs text-center p-4"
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
