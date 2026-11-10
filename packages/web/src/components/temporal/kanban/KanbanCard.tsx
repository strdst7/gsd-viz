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
        group relative rounded-xl border border-slate-800/90 bg-slate-900/80 p-3.5 
        transition-all duration-200 select-none cursor-pointer
        hover:border-cyan-500/50 hover:bg-slate-900/95 hover:shadow-lg hover:shadow-cyan-950/20
        ${isDragging ? 'opacity-30 border-dashed border-cyan-500' : ''}
        ${isOverlay ? 'shadow-2xl shadow-cyan-500/30 border-cyan-500 bg-slate-900 ring-2 ring-cyan-500/40 rotate-1 scale-102 cursor-grabbing' : ''}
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
            className="p-1 -ml-1 text-slate-500 hover:text-cyan-400 cursor-grab active:cursor-grabbing rounded hover:bg-slate-800/60 transition-colors"
            title="Drag card to move"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-xs font-bold text-white px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 shrink-0">
            {item.planId}
          </span>
          <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950/60 border border-indigo-800/50 px-1.5 py-0.5 rounded shrink-0">
            W{item.wave}
          </span>
        </div>

        <div className="shrink-0">
          {getStatusBadge(item.status)}
        </div>
      </div>

      {/* Card Title / Objective */}
      <p className="text-xs font-medium text-slate-200 line-clamp-2 leading-relaxed mb-3 group-hover:text-cyan-200 transition-colors">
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
              className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/50 text-cyan-300 border border-cyan-800/40 hover:border-cyan-400 hover:bg-cyan-900/60 cursor-pointer transition-colors"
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
              className="text-[9px] font-mono px-1 py-0.5 rounded bg-slate-800 text-slate-400 hover:text-cyan-300 hover:bg-slate-700 cursor-pointer transition-colors"
            >
              +{item.requirements.length - 3}
            </button>
          )}
        </div>
      )}

      {/* Mini Task Progress Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span>Tasks</span>
          <span>{item.completedTaskCount}/{item.taskCount} ({progressPercent}%)</span>
        </div>
        <div className="w-full bg-slate-800/80 rounded-full h-1 overflow-hidden">
          <div
            className="bg-cyan-500 h-1 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Document inspect hint on hover & comment badge */}
      <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500">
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
              className="inline-flex items-center gap-1 text-[9px] font-mono text-cyan-400 bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-800/60 px-1.5 py-0.2 rounded-full cursor-pointer transition-colors"
            >
              <MessageSquare className="w-2.5 h-2.5" />
              <span>{planComments}</span>
            </button>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity">
          <FileText className="w-3 h-3" />
          <span>Spec</span>
        </span>
      </div>
    </div>
  );
};
