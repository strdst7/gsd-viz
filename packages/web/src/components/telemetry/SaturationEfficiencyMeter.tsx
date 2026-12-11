import React from 'react';
import {
  computeContextSaturation,
  computeEfficiencyRatio,
} from '../../store/telemetry-store.ts';
import { ChamferCard } from '../ui/morph/ChamferCard.tsx';
import {
  AlertTriangle,
  Zap,
  Gauge,
  Coins,
  Cpu,
} from 'lucide-react';

export interface SaturationEfficiencyMeterProps {
  promptTokens: number;
  totalTokens: number;
  modelName?: string;
  completedTasksCount?: number;
  totalCostMicroCents?: number;
  className?: string;
}

export const SaturationEfficiencyMeter: React.FC<SaturationEfficiencyMeterProps> = ({
  promptTokens,
  totalTokens,
  modelName,
  completedTasksCount = 1,
  totalCostMicroCents = 0,
  className = '',
}) => {
  const { saturationPercentage, modelContextLimit, isWarning } = computeContextSaturation(
    promptTokens,
    modelName
  );

  const tokensPerTask = computeEfficiencyRatio(totalTokens, completedTasksCount);
  const costPerTaskMicroCents = Math.round(
    totalCostMicroCents / Math.max(1, completedTasksCount)
  );
  const costPerTaskUsd = costPerTaskMicroCents / 100_000_000;

  // Determine meter bar color
  const meterColor = isWarning
    ? 'bg-rose-500'
    : saturationPercentage > 50
    ? 'bg-amber-500'
    : 'bg-[var(--color-primary)]';

  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-2 gap-4 font-sans ${className}`}
      data-testid="saturation-efficiency-meter"
    >
      {/* Context Saturation Meter */}
      <ChamferCard
        corner="bottom-right"
        cutSize={10}
        innerClassName="p-4 bg-[var(--bg-surface)] flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-[var(--color-primary)]" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Context Saturation
              </span>
            </div>
            {isWarning && (
              <span
                className="flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse"
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                data-testid="saturation-warning-badge"
              >
                <AlertTriangle className="w-3 h-3 text-rose-400" />
                &gt;70% SATURATED
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between mb-1.5 font-mono">
            <span
              className={`text-2xl font-bold tracking-tight ${
                isWarning ? 'text-rose-400' : 'text-[var(--text-primary)]'
              }`}
              data-testid="saturation-percentage"
            >
              {saturationPercentage}%
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {promptTokens.toLocaleString()} / {modelContextLimit.toLocaleString()} ctx
            </span>
          </div>

          {/* Progress Track */}
          <div className="w-full bg-[var(--bg-subtle)] h-2 rounded-full overflow-hidden border border-[var(--border-subtle)]">
            <div
              className={`h-full ${meterColor} transition-all duration-300`}
              style={{ width: `${Math.min(100, saturationPercentage)}%` }}
            />
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
          <span className="flex items-center gap-1">
            <Cpu className="w-3.5 h-3.5 opacity-60" />
            Model Limit
          </span>
          <span className="text-[var(--text-primary)]">{modelName || 'Default 128k'}</span>
        </div>
      </ChamferCard>

      {/* Task Token Efficiency */}
      <ChamferCard
        corner="top-right"
        cutSize={10}
        innerClassName="p-4 bg-[var(--bg-surface)] flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Task Efficiency Ratio
              </span>
            </div>
            <span
              className="text-[11px] font-mono px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            >
              {completedTasksCount} {completedTasksCount === 1 ? 'TASK' : 'TASKS'}
            </span>
          </div>

          <div className="flex items-baseline justify-between mb-1.5 font-mono">
            <span
              className="text-2xl font-bold tracking-tight text-[var(--text-primary)]"
              data-testid="efficiency-ratio"
            >
              {tokensPerTask.toLocaleString()}
            </span>
            <span className="text-xs text-[var(--text-muted)]">tokens / task</span>
          </div>

          <div className="text-xs font-mono text-[var(--text-muted)]">
            Total tokens accumulated: {totalTokens.toLocaleString()}
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
          <span className="flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 opacity-60" />
            Est. Cost / Task
          </span>
          <span className="text-emerald-400 font-semibold" data-testid="efficiency-cost">
            ${costPerTaskUsd.toFixed(4)}
          </span>
        </div>
      </ChamferCard>
    </div>
  );
};
