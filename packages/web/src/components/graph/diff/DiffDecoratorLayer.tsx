import React from 'react';
import type { NodeDiffStatus } from './diff-types.ts';
import type { PlanDiffDelta } from '@gsd-viz/shared';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';

export interface DiffBadgeProps {
  status: NodeDiffStatus;
  delta?: PlanDiffDelta;
  className?: string;
}

export const DiffBadge: React.FC<DiffBadgeProps> = ({
  status,
  delta,
  className = '',
}) => {
  if (status === 'unchanged') return null;

  let text = '';
  let badgeStyle = '';
  let icon = null;

  if (status === 'added') {
    text = '+ADDED';
    badgeStyle =
      'bg-emerald-950/90 text-emerald-300 border border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse';
    icon = <Plus className="w-2.5 h-2.5 mr-0.5 inline shrink-0" />;
  } else if (status === 'modified') {
    const taskDelta = delta?.tasksAdded ? `+${delta.tasksAdded} tasks` : '~MODIFIED';
    text = taskDelta;
    badgeStyle =
      'bg-amber-950/90 text-amber-300 border border-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]';
    icon = <RefreshCw className="w-2.5 h-2.5 mr-0.5 inline shrink-0" />;
  } else if (status === 'removed') {
    text = '-REMOVED';
    badgeStyle =
      'bg-rose-950/90 text-rose-300 border border-dashed border-rose-500/80 shadow-[0_0_8px_rgba(244,63,94,0.3)] opacity-90';
    icon = <Trash2 className="w-2.5 h-2.5 mr-0.5 inline shrink-0" />;
  }

  return (
    <span
      data-testid={`diff-badge-${status}`}
      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-bold tracking-wider uppercase select-none ${badgeStyle} ${className}`}
      style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
    >
      {icon}
      <span>{text}</span>
    </span>
  );
};

export function getDiffHaloStyle(status: NodeDiffStatus): React.CSSProperties {
  if (status === 'added') {
    return {
      boxShadow: '0 0 14px rgba(16, 185, 129, 0.5)',
      borderColor: 'rgba(16, 185, 129, 0.85)',
    };
  }
  if (status === 'modified') {
    return {
      boxShadow: '0 0 14px rgba(245, 158, 11, 0.5)',
      borderColor: 'rgba(245, 158, 11, 0.85)',
    };
  }
  if (status === 'removed') {
    return {
      boxShadow: '0 0 8px rgba(244, 63, 94, 0.25)',
      borderColor: 'rgba(244, 63, 94, 0.6)',
      borderStyle: 'dashed',
      opacity: 0.45,
    };
  }
  return {};
}

export interface DiffDecoratorLayerProps {
  status: NodeDiffStatus;
  delta?: PlanDiffDelta;
  children?: React.ReactNode;
  className?: string;
  showBadge?: boolean;
}

/**
 * Reusable React decorator wrapper for graph nodes (PlanCardNode, Macro DAG, etc.).
 * Applies neon green pulse halo for added nodes, amber scanline indicators for modified nodes,
 * and ghost wireframe silhouettes for removed nodes while strictly honoring theme morphology tokens.
 */
export const DiffDecoratorLayer: React.FC<DiffDecoratorLayerProps> = ({
  status,
  delta,
  children,
  className = '',
  showBadge = true,
}) => {
  if (status === 'unchanged') {
    return <>{children}</>;
  }

  const haloStyle = getDiffHaloStyle(status);

  return (
    <div
      data-testid={`diff-decorator-${status}`}
      className={`relative transition-all duration-200 ${className} ${
        status === 'added' ? 'diff-halo-added' : ''
      } ${
        status === 'modified' ? 'diff-scanline-modified' : ''
      } ${
        status === 'removed' ? 'diff-ghost-removed filter grayscale contrast-75' : ''
      }`}
      style={{
        ...haloStyle,
        borderRadius: 'var(--theme-corner-radius, 0.25rem)',
      }}
    >
      {showBadge && (
        <div className="absolute -top-2.5 -right-2.5 z-20 pointer-events-none">
          <DiffBadge status={status} delta={delta} />
        </div>
      )}
      {children}
    </div>
  );
};
