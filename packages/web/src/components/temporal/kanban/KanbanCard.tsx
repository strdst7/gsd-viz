import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, FileText, CheckCircle2, Clock, CircleDot, AlertTriangle, MessageSquare } from 'lucide-react';
import { useProjectStore } from '../../../store/project-store.ts';
import type { KanbanItem } from './types.ts';

export interface KanbanCardProps {
  item: KanbanItem;
  isOverlay?: boolean;
}

export const KanbanCard: React.FC<KanbanCardProps> = ({ item, isOverlay = false }) => {
  const openDocument = useProjectStore((s) => s.openDocument);
  const commentsByEntity = useProjectStore((s) => s.commentsByEntity);
  const toggleCollabPanel = useProjectStore((s) => s.toggleCollabPanel);

  // Read comment count for plan or doc
  const planComments = (commentsByEntity[`plan:${item.planId}`] || []).length +
    (commentsByEntity[`doc:${item.planPath}`] || []).length;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
    data: {
      type: 'KanbanCard',
      item,
    },
    disabled: isOverlay,
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const progressPercent = item.taskCount > 0
    ? Math.round((item.completedTaskCount / item.taskCount) * 100)
    : 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
            <CheckCircle2 className="w-2.5 h-2.5" />
            Completed
          </span>
        );
      case 'in-progress':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-cyan-950/60 text-cyan-400 border border-cyan-800/50 animate-pulse">
            <Clock className="w-2.5 h-2.5" />
            In Progress
          </span>
        );
      case 'blocked':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-rose-950/60 text-rose-400 border border-rose-800/50">
            <AlertTriangle className="w-2.5 h-2.5" />
            Blocked
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-800/80 text-slate-400 border border-slate-700/60">
            <CircleDot className="w-2.5 h-2.5" />
            Planned
          </span>
        );
    }
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // Only open drawer if not interacting with drag handle
    const target = e.target as HTMLElement;
    if (target.closest('[data-drag-handle]')) {
      return;
    }
    openDocument(item.planPath);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={handleCardClick}
      className={`
        group relative p-3.5 transition-all duration-200 select-none cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:shadow-lg
        ${isDragging ? 'opacity-30 border-dashed border-[var(--accent-primary)]' : ''}
        ${isOverlay ? 'shadow-2xl shadow-[var(--accent-glow)] border-[var(--accent-primary)] bg-[var(--bg-surface)] ring-2 ring-[var(--accent-primary)] rotate-1 scale-102 cursor-grabbing' : ''}
      `}
    >
      {/* Top Bar: Drag Handle, Plan ID, Wave, Status */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            data-drag-handle
            {...attributes}
            {...listeners}
            className="p-1 -ml-1 cursor-grab active:cursor-grabbing transition-colors text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--bg-muted)]"
            title="Drag card to move"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span
            className="font-mono text-xs font-bold px-1.5 py-0.5 shrink-0 rounded bg-[var(--bg-muted)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
          >
            {item.planId}
          </span>
          <span
            className="text-[10px] font-mono px-1.5 py-0.5 shrink-0 rounded text-[var(--text-muted)] bg-[var(--bg-muted)]/70 border border-[var(--border-subtle)]"
          >
            W{item.wave}
          </span>
        </div>

        <div className="shrink-0">
          {getStatusBadge(item.status)}
        </div>
      </div>

      {/* Card Title / Objective */}
      <p
        className="text-xs font-medium line-clamp-2 leading-relaxed mb-3 transition-colors text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]"
      >
        {item.title}
      </p>

      {/* Requirements Tags */}
      {item.requirements && item.requirements.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {item.requirements.slice(0, 3).map((req) => (
            <button
              key={req}
              type="button"
              title={`Inspect requirement ${req} in REQUIREMENTS.md`}
              onClick={(e) => {
                e.stopPropagation();
                openDocument('.planning/REQUIREMENTS.md');
              }}
              className="text-[9px] font-mono px-1.5 py-0.5 cursor-pointer transition-colors rounded bg-[var(--bg-muted)] text-[var(--accent-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]"
            >
              {req}
            </button>
          ))}
          {item.requirements.length > 3 && (
            <button
              type="button"
              title="Inspect REQUIREMENTS.md"
              onClick={(e) => {
                e.stopPropagation();
                openDocument('.planning/REQUIREMENTS.md');
              }}
              className="text-[9px] font-mono px-1 py-0.5 cursor-pointer transition-colors rounded bg-[var(--bg-muted)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              +{item.requirements.length - 3}
            </button>
          )}
        </div>
      )}

      {/* Mini Task Progress Bar */}
      <div className="space-y-1">
        <div
          className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]"
        >
          <span>Tasks</span>
          <span>{item.completedTaskCount}/{item.taskCount} ({progressPercent}%)</span>
        </div>
        <div
          className="w-full overflow-hidden bg-[var(--bg-muted)] rounded-full h-1"
        >
          <div
            className="h-full transition-all duration-300 bg-[var(--accent-primary)] rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Document inspect hint on hover & comment badge */}
      <div
        className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] text-[var(--text-muted)]"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="truncate max-w-[110px] font-mono text-[9px]">{item.planPath}</span>
          {planComments > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openDocument(item.planPath);
                toggleCollabPanel(true);
              }}
              title={`${planComments} comments on this plan`}
              className="inline-flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.2 rounded-full cursor-pointer transition-colors text-[var(--accent-primary)] bg-[var(--bg-muted)] hover:bg-[var(--accent-primary)]/20 border border-[var(--border-subtle)]"
            >
              <MessageSquare className="w-2.5 h-2.5" />
              <span>{planComments}</span>
            </button>
          )}
        </div>
        <span
          className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity text-[var(--accent-primary)]"
        >
          <FileText className="w-3 h-3" />
          <span>Spec</span>
        </span>
      </div>
    </div>
  );
};
