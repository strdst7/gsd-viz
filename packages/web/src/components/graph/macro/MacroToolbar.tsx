import React from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  MapPin,
  GitFork,
} from 'lucide-react';

export interface MacroToolbarProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  showMinimap: boolean;
  onToggleMinimap: () => void;
  layoutType: 'dagre' | 'concentric' | 'force';
  onLayoutChange: (type: 'dagre' | 'concentric' | 'force') => void;
  nodeCount: number;
  edgeCount: number;
}

export const MacroToolbar: React.FC<MacroToolbarProps> = ({
  onZoomIn,
  onZoomOut,
  onFitView,
  showMinimap,
  onToggleMinimap,
  layoutType,
  onLayoutChange,
  nodeCount,
  edgeCount,
}) => {
  return (
    <div
      role="toolbar"
      aria-label="Macro Canvas Controls"
      className="absolute top-4 right-4 z-20 flex items-center gap-2 p-1.5 text-xs shadow-xl bg-[var(--bg-surface)]/90 backdrop-blur-md border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)]"
    >
      {/* Node / Edge Count Badge */}
      <div
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded-lg bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
      >
        <GitFork className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
        <span>
          <strong>{nodeCount}</strong> Nodes / <strong>{edgeCount}</strong> Edges
        </span>
      </div>

      <div className="h-4 w-px bg-[var(--border-subtle)]" />

      {/* Layout switch */}
      <div
        className="flex items-center gap-1 p-0.5 border bg-[var(--bg-muted)] border-[var(--border-subtle)] rounded-lg"
      >
        <button
          type="button"
          title="Hierarchical Dagre Layout"
          onClick={() => onLayoutChange('dagre')}
          className={`px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer rounded ${
            layoutType === 'dagre'
              ? 'bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold shadow'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
          }`}
        >
          Dagre
        </button>
        <button
          type="button"
          title="Concentric Radial Layout"
          onClick={() => onLayoutChange('concentric')}
          className={`px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer rounded ${
            layoutType === 'concentric'
              ? 'bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold shadow'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
          }`}
        >
          Concentric
        </button>
        <button
          type="button"
          title="Force-Directed Layout"
          onClick={() => onLayoutChange('force')}
          className={`px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer rounded ${
            layoutType === 'force'
              ? 'bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold shadow'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
          }`}
        >
          Force
        </button>
      </div>

      <div className="h-4 w-px bg-[var(--border-subtle)]" />

      {/* Zoom in */}
      <button
        type="button"
        title="Zoom In (+)"
        onClick={onZoomIn}
        className="p-1.5 transition-colors cursor-pointer rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)]"
      >
        <ZoomIn className="h-3.5 w-3.5" />
      </button>

      {/* Zoom out */}
      <button
        type="button"
        title="Zoom Out (-)"
        onClick={onZoomOut}
        className="p-1.5 transition-colors cursor-pointer rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)]"
      >
        <ZoomOut className="h-3.5 w-3.5" />
      </button>

      {/* Fit view */}
      <button
        type="button"
        title="Fit whole project to view"
        onClick={onFitView}
        className="p-1.5 transition-colors cursor-pointer rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)]"
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </button>

      <div className="h-4 w-px bg-[var(--border-subtle)]" />

      {/* Minimap toggle */}
      <button
        type="button"
        title={showMinimap ? 'Hide Minimap' : 'Show Minimap'}
        onClick={onToggleMinimap}
        className={`flex items-center gap-1 px-2 py-1 border transition-colors cursor-pointer rounded-lg ${
          showMinimap
            ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] border-[var(--accent-primary)]/40 font-bold'
            : 'bg-[var(--bg-muted)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
        }`}
      >
        <MapPin className="h-3.5 w-3.5" />
        <span className="text-[11px] font-medium">Minimap</span>
      </button>
    </div>
  );
};
