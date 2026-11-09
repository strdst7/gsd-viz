import React from 'react';
import {
  LayoutList,
  Columns,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { LayoutDirection } from './layout/dagre-layout.ts';

export interface GraphToolbarProps {
  currentDirection: LayoutDirection;
  onApplyLayout: (direction: LayoutDirection) => void;
  onFitView: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
}

export const GraphToolbar: React.FC<GraphToolbarProps> = ({
  currentDirection,
  onApplyLayout,
  onFitView,
  onZoomIn,
  onZoomOut,
}) => {
  return (
    <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl p-1.5 shadow-2xl">
      {/* Direction toggles */}
      <div className="flex items-center bg-slate-950/80 rounded-lg p-0.5 border border-slate-800/80">
        <button
          type="button"
          onClick={() => onApplyLayout('TB')}
          title="Top to Bottom Layout"
          className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            currentDirection === 'TB'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <LayoutList className="h-3.5 w-3.5" />
          <span>Top-Down</span>
        </button>

        <button
          type="button"
          onClick={() => onApplyLayout('LR')}
          title="Left to Right Layout"
          className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            currentDirection === 'LR'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <Columns className="h-3.5 w-3.5 rotate-90" />
          <span>Left-Right</span>
        </button>
      </div>

      <div className="h-4 w-px bg-slate-800 mx-0.5" />

      {/* Auto-Align / Reset Layout */}
      <button
        type="button"
        onClick={() => onApplyLayout(currentDirection)}
        title="Auto-align Layout"
        className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      {/* Fit to View */}
      <button
        type="button"
        onClick={onFitView}
        title="Fit View"
        className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
      >
        <Maximize2 className="h-4 w-4" />
      </button>

      {/* Optional zoom in/out if available */}
      {onZoomIn && (
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In"
          className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      )}
      {onZoomOut && (
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out"
          className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
