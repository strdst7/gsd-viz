import React, { useEffect, useState } from 'react';
import { useTelemetryStore } from '../../store/telemetry-store.ts';
import { TokenSpectrogramCanvas } from './TokenSpectrogramCanvas.tsx';
import { AgentWaterfallSwimlane } from './AgentWaterfallSwimlane.tsx';
import { SaturationEfficiencyMeter } from './SaturationEfficiencyMeter.tsx';
import { HudFrame } from '../ui/morph/HudFrame.tsx';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import {
  X,
  Activity,
  Cpu,
  Layers,
  Clock,
  Coins,
  ChevronDown,
  RefreshCw,
  Terminal,
} from 'lucide-react';

export interface AgentTelemetryDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
  className?: string;
}

export type DrawerTab = 'spectrogram' | 'waterfall' | 'saturation';

export const AgentTelemetryDrawer: React.FC<AgentTelemetryDrawerProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
  className = '',
}) => {
  const storeIsOpen = useTelemetryStore((s) => s.isDrawerOpen);
  const toggleDrawer = useTelemetryStore((s) => s.toggleDrawer);
  const runs = useTelemetryStore((s) => s.runs);
  const selectedRunId = useTelemetryStore((s) => s.selectedRunId);
  const activeRunDetail = useTelemetryStore((s) => s.activeRunDetail);
  const selectRun = useTelemetryStore((s) => s.selectRun);
  const fetchRuns = useTelemetryStore((s) => s.fetchRuns);
  const isLoadingRuns = useTelemetryStore((s) => s.isLoadingRuns);
  const isLoadingDetail = useTelemetryStore((s) => s.isLoadingDetail);

  const [activeTab, setActiveTab] = useState<DrawerTab>('spectrogram');

  // Allow controlled or uncontrolled (store-driven) isOpen
  const isDrawerOpen = propIsOpen !== undefined ? propIsOpen : (storeIsOpen || useTelemetryStore.getState().isDrawerOpen);

  const handleClose = () => {
    playTelemetrySound('click');
    if (propOnClose) {
      propOnClose();
    } else {
      toggleDrawer(false);
    }
  };

  // Handle escape key listener to close drawer
  useEffect(() => {
    if (!isDrawerOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen]);

  // Initial runs fetch if empty
  useEffect(() => {
    if (isDrawerOpen && runs.length === 0) {
      fetchRuns();
    }
  }, [isDrawerOpen, runs.length, fetchRuns]);

  // If no run selected, select the first run automatically
  useEffect(() => {
    if (isDrawerOpen && !selectedRunId && runs.length > 0) {
      selectRun(runs[0].runId);
    }
  }, [isDrawerOpen, selectedRunId, runs, selectRun]);

  if (!isDrawerOpen) return null;

  // Resolve runs and detail with fallback to store.getState() for SSR
  const effectiveRuns = runs.length > 0 ? runs : useTelemetryStore.getState().runs;
  const effectiveSelectedRunId = selectedRunId || useTelemetryStore.getState().selectedRunId;
  const effectiveDetail = activeRunDetail || useTelemetryStore.getState().activeRunDetail;
  const currentRun = effectiveRuns.find((r) => r.runId === effectiveSelectedRunId) || effectiveDetail;

  return (
    <div
      className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-[var(--bg-canvas)] border-l border-[var(--border-subtle)] shadow-2xl transition-transform duration-300 font-sans ${className}`}
      data-testid="agent-telemetry-drawer"
    >
      {/* Drawer Header */}
      <div className="flex flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="font-mono text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Agent Telemetry Station
            </span>
            {currentRun?.isStreaming && (
              <span
                className="flex items-center gap-1.5 px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 font-mono text-[10px]"
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                LIVE STREAM
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                fetchRuns();
              }}
              disabled={isLoadingRuns}
              aria-label="Refresh Runs"
              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              title="Refresh Runs"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingRuns ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Drawer"
              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              title="Close Drawer [Esc]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Run Selector & Harness Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative min-w-[200px]">
            <select
              value={effectiveSelectedRunId || ''}
              onChange={(e) => {
                playTelemetrySound('click');
                selectRun(e.target.value);
              }}
              className="w-full appearance-none bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-3 py-1.5 pr-8 text-xs font-mono transition-colors focus:border-[var(--color-primary)] focus:outline-none cursor-pointer"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              data-testid="telemetry-run-selector"
            >
              {effectiveRuns.length === 0 ? (
                <option value="">No Runs Found</option>
              ) : (
                effectiveRuns.map((r) => (
                  <option key={r.runId} value={r.runId}>
                    {r.runId} ({r.harness}) - {r.totalTurns} turns
                  </option>
                ))
              )}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 w-3.5 h-3.5 text-[var(--text-muted)]" />
          </div>

          {currentRun && (
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
              <span
                className="px-2 py-0.5 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-bold uppercase"
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              >
                {currentRun.harness}
              </span>
              <span className="flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">
                  ${(currentRun.totalCostUsd || 0).toFixed(4)}
                </span>
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 opacity-60" />
                {new Date(currentRun.startedAt).toLocaleTimeString([], { hour12: false })}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-mono select-none">
        <button
          type="button"
          onClick={() => {
            playTelemetrySound('click');
            setActiveTab('spectrogram');
          }}
          className={`flex items-center gap-1.5 px-3 py-2.5 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'spectrogram'
              ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-bold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
          data-testid="tab-spectrogram"
        >
          <Layers className="w-3.5 h-3.5" />
          Spectrogram Density
        </button>

        <button
          type="button"
          onClick={() => {
            playTelemetrySound('click');
            setActiveTab('waterfall');
          }}
          className={`flex items-center gap-1.5 px-3 py-2.5 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'waterfall'
              ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-bold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
          data-testid="tab-waterfall"
        >
          <Terminal className="w-3.5 h-3.5" />
          Execution Waterfall
        </button>

        <button
          type="button"
          onClick={() => {
            playTelemetrySound('click');
            setActiveTab('saturation');
          }}
          className={`flex items-center gap-1.5 px-3 py-2.5 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'saturation'
              ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-bold'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
          data-testid="tab-saturation"
        >
          <Cpu className="w-3.5 h-3.5" />
          Saturation & Models
        </button>
      </div>

      {/* Main Drawer Body Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoadingDetail ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-[var(--text-muted)] font-mono text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mb-2 opacity-60" />
            Loading agent telemetry details...
          </div>
        ) : !effectiveDetail ? (
          <div
            className="p-8 text-center text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] font-mono text-xs"
            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
          >
            No active agent run selected. Select a run above to inspect telemetry.
          </div>
        ) : (
          <>
            {/* View Tab 1: Spectrogram */}
            {activeTab === 'spectrogram' && (
              <div className="space-y-4">
                <TokenSpectrogramCanvas
                  turns={effectiveDetail.turns || []}
                  height={180}
                />

                {/* Turn metrics overview strip */}
                <HudFrame
                  variant="corner-brackets"
                  className="p-3 bg-[var(--bg-surface)] text-xs font-mono flex items-center justify-between text-[var(--text-muted)]"
                >
                  <div>
                    <span className="text-[10px] uppercase block opacity-70">Total Tokens</span>
                    <span className="font-bold text-[var(--text-primary)] text-sm">
                      {effectiveDetail.totalTokens.total.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase block opacity-70">Prompt / Compl</span>
                    <span className="text-[var(--text-primary)]">
                      {effectiveDetail.totalTokens.prompt.toLocaleString()} / {effectiveDetail.totalTokens.completion.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase block opacity-70">Cached Tokens</span>
                    <span className="text-cyan-400">
                      {effectiveDetail.totalTokens.cached.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase block opacity-70">Total Cost</span>
                    <span className="text-emerald-400 font-bold text-sm">
                      ${effectiveDetail.totalCostUsd.toFixed(4)}
                    </span>
                  </div>
                </HudFrame>
              </div>
            )}

            {/* View Tab 2: Execution Waterfall */}
            {activeTab === 'waterfall' && (
              <AgentWaterfallSwimlane
                turns={effectiveDetail.turns || []}
              />
            )}

            {/* View Tab 3: Saturation & Models */}
            {activeTab === 'saturation' && (
              <div className="space-y-4">
                <SaturationEfficiencyMeter
                  promptTokens={effectiveDetail.totalTokens.prompt}
                  totalTokens={effectiveDetail.totalTokens.total}
                  modelName={effectiveDetail.modelsUsed[0] || 'Unknown'}
                  completedTasksCount={Math.max(1, Math.round(effectiveDetail.totalTurns / 3))}
                  totalCostMicroCents={effectiveDetail.totalCostMicroCents}
                />

                {/* Models breakdown card */}
                <div
                  className="p-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono text-xs"
                  style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Cpu className="w-4 h-4 text-[var(--color-primary)]" />
                    <span className="font-bold uppercase tracking-wider text-[var(--text-primary)]">
                      Models Invoked in Run
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {effectiveDetail.modelsUsed.map((m) => (
                      <span
                        key={m}
                        className="px-2.5 py-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                        style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
