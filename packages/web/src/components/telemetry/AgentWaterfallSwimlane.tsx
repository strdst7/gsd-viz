import React, { useState } from 'react';
import type { AgentTurnTelemetry, AgentToolCallSpan } from '@gsd-viz/shared';
import {
  Clock,
  Wrench,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ChevronRight,
  ChevronDown,
  Terminal,
} from 'lucide-react';

export interface AgentWaterfallSwimlaneProps {
  turns: AgentTurnTelemetry[];
  maxSpansPerTurn?: number;
  onToolSelect?: (span: AgentToolCallSpan, turn: AgentTurnTelemetry) => void;
  className?: string;
}

export const AgentWaterfallSwimlane: React.FC<AgentWaterfallSwimlaneProps> = ({
  turns,
  maxSpansPerTurn = 50,
  onToolSelect,
  className = '',
}) => {
  const [expandedTurns, setExpandedTurns] = useState<Record<number, boolean>>({});
  const [selectedSpanId, setSelectedSpanId] = useState<string | null>(null);
  const [activePopoverSpan, setActivePopoverSpan] = useState<{
    span: AgentToolCallSpan;
    turn: AgentTurnTelemetry;
  } | null>(null);

  const toggleTurn = (turnIndex: number) => {
    setExpandedTurns((prev) => ({
      ...prev,
      [turnIndex]: !prev[turnIndex],
    }));
  };

  if (!turns || turns.length === 0) {
    return (
      <div
        className={`p-6 text-center text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] ${className}`}
        style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
      >
        <Terminal className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-xs font-mono uppercase tracking-wider">No Agent Turns Recorded</p>
      </div>
    );
  }

  // Calculate overall maximum turn duration to scale bars proportionally
  const maxTurnDurationMs = Math.max(1, ...turns.map((t) => t.durationMs || 100));

  return (
    <div
      className={`flex flex-col gap-3 font-sans ${className}`}
      data-testid="agent-waterfall-swimlane"
    >
      {turns.map((turn) => {
        const isExpanded = expandedTurns[turn.turnIndex] ?? true;
        const visibleTools = (turn.tools || []).slice(0, maxSpansPerTurn);
        const hasHiddenTools = (turn.tools || []).length > maxSpansPerTurn;
        const turnDuration = turn.durationMs || 0;
        const turnWidthPct = Math.min(100, Math.max(8, (turnDuration / maxTurnDurationMs) * 100));

        return (
          <div
            key={turn.turnIndex}
            className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 transition-colors"
            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            data-testid={`turn-row-${turn.turnIndex}`}
          >
            {/* Turn Header */}
            <div className="flex items-center justify-between gap-3 mb-2">
              <button
                type="button"
                onClick={() => toggleTurn(turn.turnIndex)}
                className="flex items-center gap-2 text-left hover:text-[var(--color-primary)] transition-colors focus:outline-none"
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                )}
                <span className="font-mono text-xs font-bold px-1.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
                  style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                >
                  TURN #{turn.turnIndex + 1}
                </span>
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  {turn.model || 'Unknown Model'}
                </span>
              </button>

              <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] font-mono">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {turn.durationMs}ms
                </span>
                <span className="px-1.5 py-0.5 bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
                  style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                >
                  {turn.totalTokens?.toLocaleString() ?? 0} tokens
                </span>
                <span className="text-[10px] opacity-70">
                  {new Date(turn.timestamp).toLocaleTimeString([], { hour12: false })}
                </span>
              </div>
            </div>

            {/* Turn Timeline Bar */}
            <div className="w-full bg-[var(--bg-subtle)] h-1.5 rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-[var(--color-primary)] opacity-80 transition-all duration-300"
                style={{ width: `${turnWidthPct}%` }}
              />
            </div>

            {/* Tool Spans Gantt Area */}
            {isExpanded && (
              <div className="mt-3 pl-3 border-l-2 border-[var(--border-subtle)] flex flex-col gap-2">
                {visibleTools.length === 0 ? (
                  <div className="text-[11px] text-[var(--text-muted)] italic font-mono py-1">
                    No discrete tool calls executed in this turn.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 items-center">
                    {visibleTools.map((tool) => {
                      const isSelected = selectedSpanId === tool.id;
                      const statusIcon =
                        tool.status === 'success' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        ) : tool.status === 'error' ? (
                          <AlertCircle className="w-3 h-3 text-rose-500" />
                        ) : (
                          <Loader2 className="w-3 h-3 text-amber-500 animate-spin" />
                        );

                      const badgeBg =
                        tool.status === 'error'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : tool.status === 'running'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--color-primary)]';

                      return (
                        <div key={tool.id} className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSpanId(tool.id);
                              setActivePopoverSpan({ span: tool, turn });
                              if (onToolSelect) onToolSelect(tool, turn);
                            }}
                            className={`flex items-center gap-1.5 px-2 py-1 text-xs font-mono border transition-all ${badgeBg} ${
                              isSelected ? 'ring-1 ring-[var(--color-primary)] shadow-sm' : ''
                            }`}
                            style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
                            data-testid={`tool-span-${tool.id}`}
                          >
                            {statusIcon}
                            <Wrench className="w-3 h-3 opacity-60" />
                            <span className="font-semibold">{tool.toolName}</span>
                            <span className="text-[10px] text-[var(--text-muted)]">
                              {tool.durationMs}ms
                            </span>
                          </button>
                        </div>
                      );
                    })}

                    {hasHiddenTools && (
                      <span className="text-[10px] font-mono text-[var(--text-muted)] italic">
                        +{(turn.tools || []).length - maxSpansPerTurn} more tools
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Selected Tool Span Detail Popover / Inspection Card */}
      {activePopoverSpan && (
        <div
          className="mt-3 p-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-lg animate-in fade-in"
          style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
          data-testid="tool-detail-card"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[var(--color-primary)]" />
              <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                {activePopoverSpan.span.toolName}
              </span>
              <span
                className={`text-[10px] font-mono uppercase px-1.5 py-0.5 ${
                  activePopoverSpan.span.status === 'error'
                    ? 'bg-rose-500/20 text-rose-400'
                    : activePopoverSpan.span.status === 'running'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-emerald-500/20 text-emerald-400'
                }`}
                style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              >
                {activePopoverSpan.span.status}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActivePopoverSpan(null)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] font-mono"
            >
              ✕ Close
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono text-[var(--text-muted)] mb-3">
            <div>
              <span className="text-[10px] uppercase block opacity-70">Duration</span>
              <span className="text-[var(--text-primary)] font-semibold">
                {activePopoverSpan.span.durationMs}ms
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase block opacity-70">Turn / Model</span>
              <span className="text-[var(--text-primary)]">
                #{activePopoverSpan.turn.turnIndex + 1} ({activePopoverSpan.turn.model})
              </span>
            </div>
          </div>

          {activePopoverSpan.span.error && (
            <div
              className="p-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono break-all whitespace-pre-wrap"
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
            >
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Tool Execution Error
              </div>
              {/* T-47-03: Render error string safely */}
              {activePopoverSpan.span.error}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
