import React from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  MapPin,
  GitFork,
} from 'lucide-react';
import { useProjectStore } from '../../../store/project-store.ts';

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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  return (
    <div
      role="toolbar"
      aria-label="Macro Canvas Controls"
      className={`absolute top-4 right-4 z-20 flex items-center gap-2 p-1.5 text-xs shadow-xl ${
        isWipeout
          ? 'bg-white border-2 border-black rounded-none font-mono-tech'
          : 'bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl'
      }`}
    >
      {/* Node / Edge Count Badge */}
      <div
        className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium ${
          isWipeout
            ? 'bg-neutral-100 border border-black rounded-none text-black'
            : 'rounded-lg bg-slate-800/80 border border-slate-700/50 text-slate-300'
        }`}
      >
        <GitFork className={`h-3.5 w-3.5 ${isWipeout ? 'text-[#ff001e]' : 'text-cyan-400'}`} />
        <span>
          <strong className={isWipeout ? 'text-black' : 'text-white'}>{nodeCount}</strong> Nodes / <strong className={isWipeout ? 'text-black' : 'text-white'}>{edgeCount}</strong> Edges
        </span>
      </div>

      <div className={`h-4 w-px ${isWipeout ? 'bg-black' : 'bg-slate-700/60'}`} />

      {/* Layout switch */}
      <div
        className={`flex items-center gap-1 p-0.5 border ${
          isWipeout
            ? 'bg-neutral-100 border-black rounded-none'
            : 'bg-slate-800/60 border-slate-700/40 rounded-lg'
        }`}
      >
        <button
          type="button"
          title="Hierarchical Dagre Layout"
          onClick={() => onLayoutChange('dagre')}
          className={`px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
            layoutType === 'dagre'
              ? isWipeout
                ? 'bg-black text-white font-bold'
                : 'bg-cyan-500 text-slate-950 font-bold shadow rounded'
              : isWipeout
              ? 'text-neutral-700 hover:text-black hover:bg-neutral-200'
              : 'text-slate-400 hover:text-slate-200 rounded'
          }`}
        >
          Dagre
        </button>
        <button
          type="button"
          title="Concentric Radial Layout"
          onClick={() => onLayoutChange('concentric')}
          className={`px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
            layoutType === 'concentric'
              ? isWipeout
                ? 'bg-black text-white font-bold'
                : 'bg-cyan-500 text-slate-950 font-bold shadow rounded'
              : isWipeout
              ? 'text-neutral-700 hover:text-black hover:bg-neutral-200'
              : 'text-slate-400 hover:text-slate-200 rounded'
          }`}
        >
          Concentric
        </button>
        <button
          type="button"
          title="Force-Directed Layout"
          onClick={() => onLayoutChange('force')}
          className={`px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
            layoutType === 'force'
              ? isWipeout
                ? 'bg-black text-white font-bold'
                : 'bg-cyan-500 text-slate-950 font-bold shadow rounded'
              : isWipeout
              ? 'text-neutral-700 hover:text-black hover:bg-neutral-200'
              : 'text-slate-400 hover:text-slate-200 rounded'
          }`}
        >
          Force
        </button>
      </div>

      <div className={`h-4 w-px ${isWipeout ? 'bg-black' : 'bg-slate-700/60'}`} />

      {/* Zoom in */}
      <button
        type="button"
        title="Zoom In (+)"
        onClick={onZoomIn}
        className={`p-1.5 transition-colors cursor-pointer ${
          isWipeout
            ? 'text-black hover:bg-neutral-200 rounded-none'
            : 'rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80'
        }`}
      >
        <ZoomIn className="h-3.5 w-3.5" />
      </button>

      {/* Zoom out */}
      <button
        type="button"
        title="Zoom Out (-)"
        onClick={onZoomOut}
        className={`p-1.5 transition-colors cursor-pointer ${
          isWipeout
            ? 'text-black hover:bg-neutral-200 rounded-none'
            : 'rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80'
        }`}
      >
        <ZoomOut className="h-3.5 w-3.5" />
      </button>

      {/* Fit view */}
      <button
        type="button"
        title="Fit whole project to view"
        onClick={onFitView}
        className={`p-1.5 transition-colors cursor-pointer ${
          isWipeout
            ? 'text-black hover:bg-neutral-200 rounded-none'
            : 'rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80'
        }`}
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </button>

      <div className={`h-4 w-px ${isWipeout ? 'bg-black' : 'bg-slate-700/60'}`} />

      {/* Minimap toggle */}
      <button
        type="button"
        title={showMinimap ? 'Hide Minimap' : 'Show Minimap'}
        onClick={onToggleMinimap}
        className={`flex items-center gap-1 px-2 py-1 border transition-colors cursor-pointer ${
          showMinimap
            ? isWipeout
              ? 'bg-black text-white border-black font-bold'
              : 'rounded-lg bg-cyan-950/80 text-cyan-400 border-cyan-800'
            : isWipeout
            ? 'bg-white text-black border-neutral-300 hover:border-black font-medium'
            : 'rounded-lg bg-slate-800/60 text-slate-400 border-slate-700/50 hover:text-slate-200'
        }`}
      >
        <MapPin className="h-3.5 w-3.5" />
        <span className="text-[11px] font-medium">Minimap</span>
      </button>
    </div>
  );
};
