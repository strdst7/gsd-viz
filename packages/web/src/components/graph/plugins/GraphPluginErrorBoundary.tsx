import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Terminal } from 'lucide-react';
import { playTelemetrySound } from '../../wipeout/telemetry-sound.ts';

export interface GraphPluginErrorBoundaryProps {
  pluginId: string;
  pluginName?: string;
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class GraphPluginErrorBoundary extends Component<GraphPluginErrorBoundaryProps, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    console.error(`[GraphPluginErrorBoundary] Graph ${this.props.pluginId} crashed:`, error, errorInfo);
  }

  private handleReset = (): void => {
    playTelemetrySound('click');
    this.setState({ hasError: false, error: null, errorInfo: null });
    this.props.onReset?.();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          role="alert"
          aria-label={`Graph Renderer Error: ${this.props.pluginName || this.props.pluginId}`}
          className="w-full h-full min-h-[400px] flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--text-primary)] select-none"
        >
          <div
            className="w-full max-w-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl flex flex-col gap-4"
            style={{
              clipPath: 'var(--theme-clip-cut, none)',
              borderRadius: 'var(--theme-corner-radius, 0.5rem)',
              borderWidth: 'var(--theme-border-width, 1px)',
              borderStyle: 'var(--theme-border-style, solid)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="h-5 w-5 animate-pulse" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider">
                  GRAPH TELEMETRY SYSTEM FAULT
                </span>
              </div>
              <span className="font-mono text-[10px] text-[var(--text-muted)] uppercase">
                PLUGIN: {this.props.pluginId}
              </span>
            </div>

            {/* Description */}
            <div className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-[var(--text-primary)]">
                The {this.props.pluginName || this.props.pluginId} renderer encountered an unhandled exception.
              </span>
              <span className="text-[var(--text-muted)]">
                The dashboard shell and underlying data remain fully functional. You can reload this renderer without refreshing the page.
              </span>
            </div>

            {/* Error Log */}
            {this.state.error && (
              <div className="p-3 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[11px] font-mono text-rose-300 flex items-start gap-2 overflow-x-auto max-h-36">
                <Terminal className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="font-bold">{this.state.error.name}: {this.state.error.message}</span>
                  {this.state.error.stack && (
                    <span className="text-[10px] text-[var(--text-muted)] whitespace-pre-wrap">
                      {this.state.error.stack.split('\n').slice(0, 3).join('\n')}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Action Bar */}
            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-mono font-semibold uppercase tracking-wider bg-[var(--accent-primary)] text-[var(--bg-canvas)] hover:opacity-90 transition-all cursor-pointer"
                style={{
                  borderRadius: 'var(--theme-corner-radius, 0.25rem)',
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                REINITIALIZE RENDERER
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
