import React, { useRef, useEffect, useState, useMemo } from 'react';
import type { AgentTurnTelemetry } from '@gsd-viz/shared';
import { BarChart3, DollarSign, Layers } from 'lucide-react';

export type SpectrogramMetric = 'tokens' | 'cost';

export interface TokenSpectrogramCanvasProps {
  turns: AgentTurnTelemetry[];
  metric?: SpectrogramMetric;
  onMetricChange?: (metric: SpectrogramMetric) => void;
  className?: string;
  height?: number;
}

export interface SpectrogramBucket {
  bucketIndex: number;
  startTurn: number;
  endTurn: number;
  turnsCount: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  cachedTokens: number;
  totalCostMicroCents: number;
  totalDurationMs: number;
  toolCallsCount: number;
  x: number;
  width: number;
}

export interface HoverTooltipInfo {
  x: number;
  y: number;
  bucket: SpectrogramBucket;
  singleTurn?: AgentTurnTelemetry;
}

/**
 * Calculates Level of Detail (LOD) bucketing when turns count exceeds horizontal pixels / cell minimum width.
 */
export function calculateLODBuckets(
  turns: AgentTurnTelemetry[],
  canvasWidth: number,
  minCellWidth: number = 8
): SpectrogramBucket[] {
  if (!turns || turns.length === 0 || canvasWidth <= 0) return [];

  const maxVisibleCells = Math.max(1, Math.floor(canvasWidth / minCellWidth));
  const turnCount = turns.length;

  if (turnCount <= maxVisibleCells) {
    // 1:1 mapping (each bucket is exactly 1 turn)
    const cellWidth = canvasWidth / turnCount;
    return turns.map((turn, i) => ({
      bucketIndex: i,
      startTurn: turn.turnIndex,
      endTurn: turn.turnIndex,
      turnsCount: 1,
      totalTokens: turn.totalTokens || (turn.promptTokens + turn.completionTokens + (turn.cachedTokens || 0)),
      promptTokens: turn.promptTokens || 0,
      completionTokens: turn.completionTokens || 0,
      cachedTokens: turn.cachedTokens || 0,
      totalCostMicroCents: turn.costMicroCents || 0,
      totalDurationMs: turn.durationMs || 0,
      toolCallsCount: turn.tools?.length || 0,
      x: i * cellWidth,
      width: cellWidth,
    }));
  }

  // Aggregate into LOD buckets
  const bucketCount = maxVisibleCells;
  const turnsPerBucket = turnCount / bucketCount;
  const cellWidth = canvasWidth / bucketCount;
  const buckets: SpectrogramBucket[] = [];

  for (let b = 0; b < bucketCount; b++) {
    const startIndex = Math.floor(b * turnsPerBucket);
    const endIndex = Math.min(turnCount - 1, Math.floor((b + 1) * turnsPerBucket) - 1);
    const slice = turns.slice(startIndex, Math.max(startIndex + 1, endIndex + 1));

    let totalTokens = 0;
    let promptTokens = 0;
    let completionTokens = 0;
    let cachedTokens = 0;
    let totalCostMicroCents = 0;
    let totalDurationMs = 0;
    let toolCallsCount = 0;

    for (const t of slice) {
      totalTokens += t.totalTokens || (t.promptTokens + t.completionTokens + (t.cachedTokens || 0));
      promptTokens += t.promptTokens || 0;
      completionTokens += t.completionTokens || 0;
      cachedTokens += t.cachedTokens || 0;
      totalCostMicroCents += t.costMicroCents || 0;
      totalDurationMs += t.durationMs || 0;
      toolCallsCount += t.tools?.length || 0;
    }

    buckets.push({
      bucketIndex: b,
      startTurn: slice[0]?.turnIndex ?? startIndex,
      endTurn: slice[slice.length - 1]?.turnIndex ?? endIndex,
      turnsCount: slice.length,
      totalTokens,
      promptTokens,
      completionTokens,
      cachedTokens,
      totalCostMicroCents,
      totalDurationMs,
      toolCallsCount,
      x: b * cellWidth,
      width: cellWidth,
    });
  }

  return buckets;
}

/**
 * Extracts theme color RGB from CSS variables or falls back safely (T-47-05).
 */
export function getThemeRampColor(element?: HTMLElement | null): { r: number; g: number; b: number } {
  if (typeof window === 'undefined') return { r: 59, g: 130, b: 246 }; // Default blue

  try {
    const target = element || document.documentElement;
    const computed = window.getComputedStyle(target);
    const accentVar =
      computed.getPropertyValue('--accent-primary').trim() ||
      computed.getPropertyValue('--color-primary').trim() ||
      computed.getPropertyValue('--theme-accent').trim();

    if (accentVar) {
      // If hex: #RRGGBB
      if (accentVar.startsWith('#')) {
        const hex = accentVar.slice(1);
        if (hex.length === 6) {
          return {
            r: parseInt(hex.slice(0, 2), 16),
            g: parseInt(hex.slice(2, 4), 16),
            b: parseInt(hex.slice(4, 6), 16),
          };
        }
      }
      // If rgb/rgba: rgb(r, g, b)
      const rgbMatch = accentVar.match(/\d+/g);
      if (rgbMatch && rgbMatch.length >= 3) {
        return {
          r: parseInt(rgbMatch[0], 10),
          g: parseInt(rgbMatch[1], 10),
          b: parseInt(rgbMatch[2], 10),
        };
      }
    }
  } catch {
    // ignore and fallback
  }

  return { r: 59, g: 130, b: 246 };
}

export const TokenSpectrogramCanvas: React.FC<TokenSpectrogramCanvasProps> = ({
  turns,
  metric: externalMetric,
  onMetricChange,
  className = '',
  height = 160,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [internalMetric, setInternalMetric] = useState<SpectrogramMetric>('tokens');
  const [hoverInfo, setHoverInfo] = useState<HoverTooltipInfo | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(600);

  const activeMetric = externalMetric ?? internalMetric;

  const handleMetricToggle = (next: SpectrogramMetric) => {
    setInternalMetric(next);
    if (onMetricChange) onMetricChange(next);
  };

  // Observe container dimensions with debounce (T-47-04)
  useEffect(() => {
    if (!containerRef.current) return;
    const element = containerRef.current;

    let timeoutId: any = null;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const entry = entries[0];
      const width = entry.contentRect.width;
      if (width > 0) {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          setContainerWidth(width);
        }, 50);
      }
    });

    observer.observe(element);
    if (element.clientWidth > 0) {
      setContainerWidth(element.clientWidth);
    }

    return () => {
      observer.disconnect();
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  // Compute LOD buckets
  const buckets = useMemo(() => {
    return calculateLODBuckets(turns, containerWidth);
  }, [turns, containerWidth]);

  // Max value calculation for normalization
  const maxValue = useMemo(() => {
    if (buckets.length === 0) return 1;
    if (activeMetric === 'tokens') {
      return Math.max(1, ...buckets.map((b) => b.totalTokens));
    } else {
      return Math.max(1, ...buckets.map((b) => b.totalCostMicroCents));
    }
  }, [buckets, activeMetric]);

  // Render to Canvas 2D matrix
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || containerWidth <= 0 || height <= 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    canvas.width = containerWidth * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${containerWidth}px`;
    canvas.style.height = `${height}px`;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Clear background
    ctx.clearRect(0, 0, containerWidth, height);

    if (buckets.length === 0) {
      ctx.restore();
      return;
    }

    const { r, g, b } = getThemeRampColor(containerRef.current);

    // Draw background subtle grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const gridYSteps = 4;
    for (let i = 1; i < gridYSteps; i++) {
      const y = (height / gridYSteps) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(containerWidth, y);
      ctx.stroke();
    }

    // Render Heatmap Matrix Columns
    const bottomPadding = 20; // for turn axis labels
    const effectiveHeight = height - bottomPadding;

    for (let i = 0; i < buckets.length; i++) {
      const bucket = buckets[i];
      const val = activeMetric === 'tokens' ? bucket.totalTokens : bucket.totalCostMicroCents;
      const intensity = Math.min(1, Math.max(0.08, val / maxValue));

      // Draw density bar
      const barHeight = Math.max(4, effectiveHeight * intensity);
      const barY = effectiveHeight - barHeight;

      // Color gradient for the bar
      const grad = ctx.createLinearGradient(bucket.x, barY, bucket.x, effectiveHeight);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${Math.min(1, intensity + 0.3)})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.15)`);

      ctx.fillStyle = grad;
      // Draw bar with subtle spacing
      const pad = bucket.width > 3 ? 1 : 0;
      ctx.fillRect(bucket.x, barY, Math.max(1, bucket.width - pad), barHeight);

      // Draw top crest highlight
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, intensity + 0.5)})`;
      ctx.fillRect(bucket.x, barY, Math.max(1, bucket.width - pad), 2);
    }

    // Draw bottom turn axis markers
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.font = '9px monospace';
    ctx.textBaseline = 'top';

    if (buckets.length > 0) {
      // First turn
      ctx.fillText(`T#${buckets[0].startTurn + 1}`, 4, effectiveHeight + 6);
      // Last turn
      const last = buckets[buckets.length - 1];
      const lastLabel = `T#${last.endTurn + 1}`;
      const textMetrics = ctx.measureText(lastLabel);
      ctx.fillText(lastLabel, Math.max(0, containerWidth - textMetrics.width - 4), effectiveHeight + 6);
    }

    ctx.restore();
  }, [buckets, containerWidth, height, activeMetric, maxValue]);

  // Mouse move handler for hover hit-testing
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || buckets.length === 0) {
      setHoverInfo(null);
      return;
    }

    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (mouseX < 0 || mouseX > rect.width || mouseY < 0 || mouseY > rect.height) {
      setHoverInfo(null);
      return;
    }

    // Find bucket
    const bucket = buckets.find((b) => mouseX >= b.x && mouseX < b.x + b.width);
    if (!bucket) {
      setHoverInfo(null);
      return;
    }

    let singleTurn: AgentTurnTelemetry | undefined;
    if (bucket.turnsCount === 1) {
      singleTurn = turns.find((t) => t.turnIndex === bucket.startTurn);
    }

    setHoverInfo({
      x: mouseX,
      y: mouseY,
      bucket,
      singleTurn,
    });
  };

  const handleMouseLeave = () => {
    setHoverInfo(null);
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 font-sans ${className}`}
      style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
      data-testid="token-spectrogram-container"
    >
      {/* Header with metric switcher */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[var(--color-primary)]" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Token / Cost Density Spectrogram
          </span>
          <span className="text-[10px] font-mono text-[var(--text-muted)]">
            ({turns.length} {turns.length === 1 ? 'Turn' : 'Turns'})
          </span>
        </div>

        {/* View toggle */}
        <div
          className="flex items-center p-0.5 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[10px] font-mono"
          style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
        >
          <button
            type="button"
            onClick={() => handleMetricToggle('tokens')}
            className={`flex items-center gap-1 px-2 py-0.5 transition-colors cursor-pointer ${
              activeMetric === 'tokens'
                ? 'bg-[var(--color-primary)] text-white font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            data-testid="toggle-metric-tokens"
          >
            <BarChart3 className="w-3 h-3" />
            Tokens
          </button>
          <button
            type="button"
            onClick={() => handleMetricToggle('cost')}
            className={`flex items-center gap-1 px-2 py-0.5 transition-colors cursor-pointer ${
              activeMetric === 'cost'
                ? 'bg-[var(--color-primary)] text-white font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            data-testid="toggle-metric-cost"
          >
            <DollarSign className="w-3 h-3" />
            Cost
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="relative w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="block w-full cursor-crosshair"
          data-testid="token-spectrogram-canvas"
        />

        {/* Interactive Floating Tooltip HUD */}
        {hoverInfo && (
          <div
            className="pointer-events-none absolute z-30 p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] shadow-2xl text-xs font-mono text-[var(--text-primary)]"
            style={{
              left: Math.min(Math.max(10, hoverInfo.x - 70), Math.max(10, containerWidth - 190)),
              top: Math.max(10, hoverInfo.y - 120),
              borderRadius: 'var(--theme-corner-radius, 0.25rem)',
              minWidth: '170px',
            }}
            data-testid="spectrogram-tooltip"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-1 mb-1.5 font-bold text-[11px]">
              <span className="text-[var(--color-primary)]">
                {hoverInfo.bucket.turnsCount > 1
                  ? `Turns #${hoverInfo.bucket.startTurn + 1} - #${hoverInfo.bucket.endTurn + 1}`
                  : `Turn #${hoverInfo.bucket.startTurn + 1}`}
              </span>
              <span className="text-[var(--text-muted)] text-[10px]">
                {hoverInfo.bucket.totalDurationMs}ms
              </span>
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Total Tokens:</span>
                <span className="font-bold">{hoverInfo.bucket.totalTokens.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[10px] text-[var(--text-muted)] pl-1">
                <span>Prompt / Compl:</span>
                <span>
                  {hoverInfo.bucket.promptTokens.toLocaleString()} / {hoverInfo.bucket.completionTokens.toLocaleString()}
                </span>
              </div>
              {hoverInfo.bucket.cachedTokens > 0 && (
                <div className="flex justify-between text-[10px] text-[var(--text-muted)] pl-1">
                  <span>Cached:</span>
                  <span className="text-cyan-400">{hoverInfo.bucket.cachedTokens.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 border-t border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Cost USD:</span>
                <span className="text-emerald-400 font-bold">
                  ${(hoverInfo.bucket.totalCostMicroCents / 100_000_000).toFixed(5)}
                </span>
              </div>
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>Tool Calls:</span>
                <span>{hoverInfo.bucket.toolCallsCount}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
