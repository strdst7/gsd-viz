import React from 'react';
import { AlertCircle, AlertTriangle, Info, ExternalLink, X } from 'lucide-react';
import type { ConsolidatedAlert } from '@gsd-viz/shared';
import { useProjectStore } from '../../store/project-store.ts';

export interface AlertCardProps {
  alert: ConsolidatedAlert;
  onDismiss?: (fingerprint: string) => void;
  onNavigateToPlan?: (planId: string) => void;
}

export const AlertCard: React.FC<AlertCardProps> = ({
  alert,
  onDismiss,
  onNavigateToPlan,
}) => {
  const openDocument = useProjectStore((s) => s.openDocument);
  const selectPhase = useProjectStore((s) => s.selectPhase);
  const snapshot = useProjectStore((s) => s.projectSnapshot);

  const isCritical = alert.severity === 'critical';
  const isWarning = alert.severity === 'warning';

  const severityBadgeClass = isCritical
    ? 'bg-rose-950/80 text-rose-300 border-rose-800/80'
    : isWarning
    ? 'bg-amber-950/80 text-amber-300 border-amber-800/80'
    : 'bg-blue-950/80 text-blue-300 border-blue-800/80';

  const cardBorderClass = isCritical
    ? 'border-rose-900/60 bg-rose-950/10 hover:border-rose-700/80'
    : isWarning
    ? 'border-amber-900/60 bg-amber-950/10 hover:border-amber-700/80'
    : 'border-slate-800 bg-slate-900/40 hover:border-slate-700';

  const handleInspectPlan = (nodeId: string) => {
    if (onNavigateToPlan) {
      onNavigateToPlan(nodeId);
      return;
    }

    // Try finding phase from snapshot for this node/plan
    let targetPhaseSlug: string | null = null;
    if (snapshot) {
      for (const phase of snapshot.phases) {
        if (phase.plans.some((p) => p.id === nodeId || String(p.plan) === nodeId)) {
          targetPhaseSlug = phase.slug || String(phase.number);
          break;
        }
      }
    }

    if (targetPhaseSlug) {
      selectPhase(targetPhaseSlug);
      openDocument(`.planning/phases/${targetPhaseSlug}/${nodeId}-PLAN.md`);
    } else {
      // Fallback
      openDocument(`.planning/phases/${nodeId}/${nodeId}-PLAN.md`);
    }
  };

  return (
    <div
      className={`rounded-lg border p-3.5 transition-all text-xs flex flex-col justify-between space-y-2 select-text ${cardBorderClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start space-x-2">
          {isCritical ? (
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          ) : isWarning ? (
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
          )}

          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-sm text-[var(--text-primary)]">
                {alert.title}
              </span>
              <span
                className={`text-[10px] font-mono uppercase px-1.5 py-0.2 rounded border font-bold ${severityBadgeClass}`}
              >
                {alert.severity}
              </span>
              {alert.count > 1 && (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {alert.count}x
                </span>
              )}
            </div>

            <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">
              {alert.message}
            </p>
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={() => onDismiss(alert.fingerprint)}
            className="text-slate-500 hover:text-slate-300 p-1 rounded transition-colors"
            title="Dismiss alert"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Affected nodes and Action Footer */}
      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] text-[var(--text-muted)] font-mono">
            Affected:
          </span>
          {alert.affectedNodes.length > 0 ? (
            alert.affectedNodes.map((node) => (
              <button
                key={node}
                type="button"
                onClick={() => handleInspectPlan(node)}
                className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-muted)] hover:bg-[var(--accent-primary)] hover:text-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors inline-flex items-center gap-1 cursor-pointer"
                title={`Inspect plan ${node}`}
              >
                <span>{node}</span>
                <ExternalLink className="h-2.5 w-2.5 opacity-70" />
              </button>
            ))
          ) : (
            <span className="text-[10px] text-slate-500 font-mono">none</span>
          )}
        </div>

        {alert.affectedNodes.length > 0 && (
          <button
            type="button"
            onClick={() => handleInspectPlan(alert.affectedNodes[0])}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            <span>Inspect Plan</span>
            <ExternalLink className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
};
