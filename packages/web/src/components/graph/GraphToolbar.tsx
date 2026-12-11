import React from 'react';
import {
  LayoutList,
  Columns,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Map,
} from 'lucide-react';
import type { LayoutDirection } from './layout/dagre-layout.ts';

export interface GraphToolbarProps {
  currentDirection: LayoutDirection;
  onApplyLayout: (direction: LayoutDirection) => void;
  onFitView: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  showMinimap?: boolean;
  onToggleMinimap?: () => void;
}

export const GraphToolbar: React.FC<GraphToolbarProps> = ({
  currentDirection,
  onApplyLayout,
  onFitView,
  onZoomIn,
  onZoomOut,
  showMinimap = true,
  onToggleMinimap,
}) => {
  return (
    <div
      className="absolute top-4 right-4 z-20 flex items-center gap-1.5 p-1.5 shadow-2xl bg-[var(--bg-surface)]/90 backdrop-blur-md border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)]"
    >
      {/* Direction toggles */}
      <div
        className="flex items-center p-0.5 border bg-[var(--bg-muted)] border-[var(--border-subtle)] rounded-lg"
      >
        <button
          type="button"
          onClick={() => onApplyLayout('TB')}
          title="Top to Bottom Layout"
          className={`px-2.5 py-1.5 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            currentDirection === 'TB'
              ? 'bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold rounded-md shadow-sm'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] rounded-md'
          }`}
        >
          <LayoutList className="h-3.5 w-3.5" />
          <span>Top-Down</span>
        </button>

        <button
          type="button"
          onClick={() => onApplyLayout('LR')}
          title="Left to Right Layout"
          className={`px-2.5 py-1.5 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            currentDirection === 'LR'
              ? 'bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold rounded-md shadow-sm'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] rounded-md'
          }`}
        >
          <Columns className="h-3.5 w-3.5 rotate-90" />
          <span>Left-Right</span>
        </button>
      </div>

      <div className="h-4 w-px mx-0.5 bg-[var(--border-subtle)]" />

      {/* Auto-Align / Reset Layout */}
      <button
        type="button"
        onClick={() => onApplyLayout(currentDirection)}
        title="Auto-align Layout"
        className="p-1.5 transition-colors cursor-pointer text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] rounded-lg"
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      {/* Fit to View */}
      <button
        type="button"
        onClick={onFitView}
        title="Fit View"
        className="p-1.5 transition-colors cursor-pointer text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] rounded-lg"
      >
        <Maximize2 className="h-4 w-4" />
      </button>

      {/* Optional zoom in/out if available */}
      {onZoomIn && (
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In"
          className="p-1.5 transition-colors cursor-pointer text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] rounded-lg"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      )}
      {onZoomOut && (
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out"
          className="p-1.5 transition-colors cursor-pointer text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] rounded-lg"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
      )}
      {/* Minimap toggle button */}
      {onToggleMinimap && (
        <button
          type="button"
          onClick={onToggleMinimap}
          title={`Toggle Minimap (M) - ${showMinimap ? 'Enabled' : 'Disabled'}`}
          className={`p-1.5 transition-colors cursor-pointer rounded-lg ${
            showMinimap
              ? 'text-[var(--accent-primary)] bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/30'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
          }`}
        >
          <Map className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
