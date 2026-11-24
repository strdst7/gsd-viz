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
import { useProjectStore } from '../../store/project-store.ts';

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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  return (
    <div
      className={`absolute top-4 right-4 z-20 flex items-center gap-1.5 p-1.5 shadow-2xl ${
        isWipeout
          ? 'bg-white border-2 border-black rounded-none'
          : 'bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl'
      }`}
    >
      {/* Direction toggles */}
      <div
        className={`flex items-center p-0.5 border ${
          isWipeout
            ? 'bg-neutral-100 border-black rounded-none'
            : 'bg-slate-950/80 border-slate-800/80 rounded-lg'
        }`}
      >
        <button
          type="button"
          onClick={() => onApplyLayout('TB')}
          title="Top to Bottom Layout"
          className={`px-2.5 py-1.5 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            isWipeout
              ? currentDirection === 'TB'
                ? 'bg-[#ff001e] text-white font-bold font-condensed'
                : 'text-black hover:bg-neutral-200 font-condensed'
              : currentDirection === 'TB'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm rounded-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-md'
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
            isWipeout
              ? currentDirection === 'LR'
                ? 'bg-[#ff001e] text-white font-bold font-condensed'
                : 'text-black hover:bg-neutral-200 font-condensed'
              : currentDirection === 'LR'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm rounded-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-md'
          }`}
        >
          <Columns className="h-3.5 w-3.5 rotate-90" />
          <span>Left-Right</span>
        </button>
      </div>

      <div className={`h-4 w-px mx-0.5 ${isWipeout ? 'bg-black' : 'bg-slate-800'}`} />

      {/* Auto-Align / Reset Layout */}
      <button
        type="button"
        onClick={() => onApplyLayout(currentDirection)}
        title="Auto-align Layout"
        className={`p-1.5 transition-colors cursor-pointer ${
          isWipeout
            ? 'text-black hover:text-[#ff001e] hover:bg-neutral-100 rounded-none'
            : 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 rounded-lg'
        }`}
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      {/* Fit to View */}
      <button
        type="button"
        onClick={onFitView}
        title="Fit View"
        className={`p-1.5 transition-colors cursor-pointer ${
          isWipeout
            ? 'text-black hover:text-[#ff001e] hover:bg-neutral-100 rounded-none'
            : 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 rounded-lg'
        }`}
      >
        <Maximize2 className="h-4 w-4" />
      </button>

      {/* Optional zoom in/out if available */}
      {onZoomIn && (
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In"
          className={`p-1.5 transition-colors cursor-pointer ${
            isWipeout
              ? 'text-black hover:text-[#ff001e] hover:bg-neutral-100 rounded-none'
              : 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 rounded-lg'
          }`}
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      )}
      {onZoomOut && (
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out"
          className={`p-1.5 transition-colors cursor-pointer ${
            isWipeout
              ? 'text-black hover:text-[#ff001e] hover:bg-neutral-100 rounded-none'
              : 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 rounded-lg'
          }`}
        >
          <ZoomOut className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
