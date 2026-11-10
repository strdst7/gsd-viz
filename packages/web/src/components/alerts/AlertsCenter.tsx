import React, { useState, useMemo } from 'react';
import { Bell, ShieldCheck, X, CheckCheck, Filter } from 'lucide-react';
import { useProjectStore } from '../../store/project-store.ts';
import { AlertCard } from './AlertCard.tsx';

export interface AlertsCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

type FilterSeverity = 'all' | 'critical' | 'warning';

export const AlertsCenter: React.FC<AlertsCenterProps> = ({ isOpen, onClose }) => {
  const activeAlerts = useProjectStore((s) => s.activeAlerts);
  const dismissAlert = useProjectStore((s) => s.dismissAlert);
  const clearAlerts = useProjectStore((s) => s.clearAlerts);

  const [severityFilter, setSeverityFilter] = useState<FilterSeverity>('all');

  const filteredAlerts = useMemo(() => {
    if (severityFilter === 'all') return activeAlerts;
    return activeAlerts.filter((a) => a.severity === severityFilter);
  }, [activeAlerts, severityFilter]);

  const criticalCount = activeAlerts.filter((a) => a.severity === 'critical').length;
  const warningCount = activeAlerts.filter((a) => a.severity === 'warning').length;

  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-14 w-96 sm:w-[450px] max-h-[80vh] flex flex-col bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl rounded-b-xl z-[60] animate-in fade-in slide-in-from-top-2 duration-150 backdrop-blur-md">
      {/* Header */}
      <div className="p-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Bell className="h-4 w-4 text-[var(--accent-primary)]" />
          <span className="font-semibold text-sm text-[var(--text-primary)]">
            Alerts & Anomalies
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full font-mono font-bold bg-[var(--bg-muted)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
            {activeAlerts.length}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {activeAlerts.length > 0 && (
            <button
              type="button"
              onClick={clearAlerts}
              className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors px-2 py-1 rounded hover:bg-[var(--bg-muted)] cursor-pointer"
              title="Clear all alerts"
            >
              <CheckCheck className="h-3 w-3" />
              <span>Clear All</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="px-3.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-1">
          <Filter className="h-3 w-3 text-[var(--text-muted)] mr-1" />
          <button
            type="button"
            onClick={() => setSeverityFilter('all')}
            className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              severityFilter === 'all'
                ? 'bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({activeAlerts.length})
          </button>
          <button
            type="button"
            onClick={() => setSeverityFilter('critical')}
            className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              severityFilter === 'critical'
                ? 'bg-rose-500 text-white font-bold'
                : 'text-rose-400/80 hover:text-rose-300'
            }`}
          >
            Critical ({criticalCount})
          </button>
          <button
            type="button"
            onClick={() => setSeverityFilter('warning')}
            className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              severityFilter === 'warning'
                ? 'bg-amber-500 text-black font-bold'
                : 'text-amber-400/80 hover:text-amber-300'
            }`}
          >
            Warnings ({warningCount})
          </button>
        </div>
      </div>

      {/* Alerts List */}
      <div className="overflow-y-auto p-3.5 space-y-2.5 max-h-[60vh] select-none">
        {filteredAlerts.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-2 text-[var(--text-muted)]">
            <ShieldCheck className="h-8 w-8 text-emerald-400 opacity-80" />
            <p className="text-xs font-medium text-[var(--text-primary)]">
              No active anomalies detected
            </p>
            <p className="text-[11px] text-[var(--text-muted)] max-w-xs">
              Project execution graph is healthy. No circular dependencies, missing edges, or bottlenecks flagged.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => (
            <AlertCard
              key={alert.fingerprint}
              alert={alert}
              onDismiss={dismissAlert}
            />
          ))
        )}
      </div>
    </div>
  );
};
