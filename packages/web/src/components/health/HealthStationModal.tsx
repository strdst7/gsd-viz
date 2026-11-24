import React, { useState, useEffect } from 'react';
import {
  X,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Info,
  Wrench,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  fetchHealthDiagnostics,
  executeHealthRemediation,
  type HealthReport,
  type DiagnosticIssue,
} from '../../lib/health-api.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { ChamferCard } from '../ui/morph/index.ts';

export interface HealthStationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onHealthUpdate?: (report: HealthReport) => void;
}

export const HealthStationModal: React.FC<HealthStationModalProps> = ({
  isOpen,
  onClose,
  onHealthUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'drift' | 'fixes'>('overview');
  const [report, setReport] = useState<HealthReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [remediating, setRemediating] = useState<string | null>(null);
  const [remediationMsg, setRemediationMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const loadDiagnostics = async (force: boolean = false) => {
    try {
      setLoading(true);
      const data = await fetchHealthDiagnostics(force);
      setReport(data);
      if (onHealthUpdate) onHealthUpdate(data);
    } catch (err) {
      console.error('Failed to load diagnostics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadDiagnostics(false);
      setRemediationMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRemediate = async (action: string, target?: string) => {
    // Confirmation prompt for actions
    const confirmed = window.confirm(`Are you sure you want to run remediation: "${action}"?`);
    if (!confirmed) return;

    try {
      setRemediating(action);
      setRemediationMsg(null);
      playTelemetrySound('nav');
      const res = await executeHealthRemediation(action, target);
      setRemediationMsg({ text: res.message, isError: false });
      playTelemetrySound('victory');
      await loadDiagnostics(true);
    } catch (err: any) {
      setRemediationMsg({ text: err.message || 'Remediation failed', isError: true });
      playTelemetrySound('alert');
    } finally {
      setRemediating(null);
    }
  };

  const score = report?.score ?? 100;
  const status = report?.status ?? 'healthy';

  const scoreColor =
    status === 'healthy'
      ? 'text-emerald-500'
      : status === 'degraded'
      ? 'text-amber-500'
      : 'text-rose-500';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="health-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none"
    >
      <div className="relative w-full max-w-3xl flex flex-col max-h-[85vh] text-[var(--text-primary)] shadow-2xl">
        {/* Decoupled Background Visual Shell (prevents clip-path from clipping popovers/menus) */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <ChamferCard
            cutSize={12}
            corner="bottom-right"
            className="w-full h-full border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          />
        </div>

        {/* Foreground Content Container */}
        <div className="relative z-10 flex flex-col flex-1 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] ${scoreColor}`}>
                {status === 'healthy' ? (
                  <ShieldCheck className="h-5 w-5" />
                ) : status === 'degraded' ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <AlertOctagon className="h-5 w-5" />
                )}
              </div>
              <div>
                <h2 id="health-modal-title" className="text-base font-bold tracking-tight">GSD Health Station & Diagnostics</h2>
                <p className="text-xs text-[var(--text-muted)] font-mono">
                  Automated schema validation, codebase drift analysis & orphan detection
                </p>
              </div>
            </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                loadDiagnostics(true);
              }}
              disabled={loading}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-all cursor-pointer disabled:opacity-50"
              title="Re-run Diagnostic Scan"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                onClose();
              }}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-all cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[var(--border-subtle)] px-6 bg-[var(--bg-surface)]">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-4 text-xs font-mono font-medium border-b-2 transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('drift')}
            className={`py-3 px-4 text-xs font-mono font-medium border-b-2 transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'drift'
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>Drift & Anomalies</span>
            {report && report.issues.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-500 font-bold">
                {report.issues.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('fixes')}
            className={`py-3 px-4 text-xs font-mono font-medium border-b-2 transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'fixes'
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>1-Click Remediation</span>
            {report && report.issues.filter((i) => i.remediable).length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500/20 text-emerald-500 font-bold">
                {report.issues.filter((i) => i.remediable).length}
              </span>
            )}
          </button>
        </div>

        {/* Feedback Banner */}
        {remediationMsg && (
          <div
            className={`px-6 py-2 text-xs font-mono border-b ${
              remediationMsg.isError
                ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            }`}
          >
            {remediationMsg.text}
          </div>
        )}

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Score Display */}
              <div className="flex flex-col sm:flex-row items-center justify-between p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] gap-6">
                <div className="flex items-center space-x-6">
                  <div className="relative flex items-center justify-center w-24 h-24 rounded-full border-4 border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-inner">
                    <span className={`text-3xl font-black font-mono ${scoreColor}`}>{score}</span>
                    <span className="absolute bottom-2 text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-mono">
                      SCORE
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">System Integrity: {status.toUpperCase()}</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm">
                      {status === 'healthy'
                        ? 'Planning directory matches GSD specification contracts. Zero structural blockers detected.'
                        : 'Discrepancies found between planning files, schema contracts, or codebase state.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 w-full sm:w-auto text-xs font-mono">
                  <div className="flex items-center justify-between gap-4 p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">Scan Duration:</span>
                    <span className="font-semibold">{report?.durationMs ?? 0}ms</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">Total Issues:</span>
                    <span className="font-semibold">{report?.summary.totalIssues ?? 0}</span>
                  </div>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]">
                  <span className="text-[var(--text-muted)] block text-[10px] uppercase">Schema Contract</span>
                  <span className={`text-base font-bold mt-1 block ${report?.metrics.schemaValid ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {report?.metrics.schemaValid ? 'VALID' : 'VIOLATION'}
                  </span>
                </div>
                <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]">
                  <span className="text-[var(--text-muted)] block text-[10px] uppercase">Codebase Drift</span>
                  <span className={`text-base font-bold mt-1 block ${report?.metrics.codebaseDriftDetected ? 'text-amber-500' : 'text-emerald-500'}`}>
                    {report?.metrics.codebaseDriftDetected ? 'DRIFTED' : 'IN-SYNC'}
                  </span>
                </div>
                <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]">
                  <span className="text-[var(--text-muted)] block text-[10px] uppercase">Orphan Items</span>
                  <span className="text-base font-bold mt-1 block text-[var(--text-primary)]">
                    {report?.metrics.orphanCount ?? 0}
                  </span>
                </div>
                <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]">
                  <span className="text-[var(--text-muted)] block text-[10px] uppercase">Unmapped REQs</span>
                  <span className="text-base font-bold mt-1 block text-[var(--text-primary)]">
                    {report?.metrics.unmappedRequirementsCount ?? 0}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'drift' && (
            <div className="space-y-3">
              {report && report.issues.length === 0 ? (
                <div className="text-center py-12 text-[var(--text-muted)] text-sm font-mono">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                  No drift or structural issues detected. All planning contracts are clean!
                </div>
              ) : (
                report?.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] flex items-start justify-between gap-4 text-xs font-mono"
                  >
                    <div className="flex items-start space-x-3">
                      <span
                        className={`mt-0.5 p-1 rounded ${
                          issue.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-500'
                            : issue.severity === 'warning'
                            ? 'bg-amber-500/20 text-amber-500'
                            : 'bg-blue-500/20 text-blue-500'
                        }`}
                      >
                        {issue.severity === 'critical' ? (
                          <AlertOctagon className="h-3.5 w-3.5" />
                        ) : issue.severity === 'warning' ? (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        ) : (
                          <Info className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-[var(--text-primary)]">{issue.message}</span>
                          <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                            {issue.category}
                          </span>
                        </div>
                        {issue.file && (
                          <div className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">
                            Path: {issue.file}
                          </div>
                        )}
                      </div>
                    </div>

                    {issue.remediable && issue.remediationAction && (
                      <button
                        type="button"
                        onClick={() => handleRemediate(issue.remediationAction!, issue.file)}
                        disabled={remediating === issue.remediationAction}
                        className="px-2.5 py-1 rounded bg-[var(--bg-surface)] hover:bg-[var(--accent-primary)] hover:text-white border border-[var(--border-subtle)] text-[10px] text-[var(--text-secondary)] transition-all cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        {remediating === issue.remediationAction ? 'Fixing...' : 'Fix Now'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'fixes' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]">
                <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-[var(--text-primary)]">
                  Deterministic Remediation Policies
                </h4>
                <p className="text-xs text-[var(--text-muted)] mt-1 font-mono">
                  Safe operations that synchronize project caches, recalculate state snapshots, and clean empty orphan directories. Destructive mutations are guarded with confirmation prompts.
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-4">
                  <div>
                    <h5 className="text-xs font-bold font-mono">Generate State Snapshot</h5>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono">
                      Re-runs `gsd-tools state-snapshot` to refresh STATE.md and cache metrics.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemediate('state-snapshot')}
                    disabled={remediating === 'state-snapshot'}
                    className="px-3 py-1.5 rounded-md bg-[var(--bg-muted)] hover:bg-[var(--accent-primary)] hover:text-white border border-[var(--border-subtle)] text-xs font-mono font-medium transition-all cursor-pointer disabled:opacity-50"
                  >
                    {remediating === 'state-snapshot' ? 'Running...' : 'Execute Snapshot'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)] flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
          <div className="flex items-center space-x-2">
            <Clock className="h-3.5 w-3.5" />
            <span>Last Scan: {report ? new Date(report.timestamp).toLocaleTimeString() : 'Never'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--border-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-medium transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
        </div>
      </div>
    </div>
  );
};
