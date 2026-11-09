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
      className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-1.5 rounded-xl shadow-xl text-xs"
    >
      {/* Node / Edge Count Badge */}
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50 text-slate-300 font-mono font-medium">
        <GitFork className="h-3.5 w-3.5 text-cyan-400" />
        <span>
          <strong className="text-white">{nodeCount}</strong> Nodes / <strong className="text-white">{edgeCount}</strong> Edges
        </span>
      </div>

      <div className="h-4 w-px bg-slate-700/60" />

      {/* Layout switch */}
      <div className="flex items-center gap-1 bg-slate-800/60 rounded-lg p-0.5 border border-slate-700/40">
        <button
          type="button"
          title="Hierarchical Dagre Layout"
          onClick={() => onLayoutChange('dagre')}
          className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
            layoutType === 'dagre'
              ? 'bg-cyan-500 text-slate-950 font-bold shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Dagre
        </button>
        <button
          type="button"
          title="Concentric Radial Layout"
          onClick={() => onLayoutChange('concentric')}
          className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
            layoutType === 'concentric'
              ? 'bg-cyan-500 text-slate-950 font-bold shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Concentric
        </button>
        <button
          type="button"
          title="Force-Directed Layout"
          onClick={() => onLayoutChange('force')}
          className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
            layoutType === 'force'
              ? 'bg-cyan-500 text-slate-950 font-bold shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Force
        </button>
      </div>

      <div className="h-4 w-px bg-slate-700/60" />

      {/* Zoom in */}
      <button
        type="button"
        title="Zoom In (+)"
        onClick={onZoomIn}
        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
      >
        <ZoomIn className="h-3.5 w-3.5" />
      </button>

      {/* Zoom out */}
      <button
        type="button"
        title="Zoom Out (-)"
        onClick={onZoomOut}
        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
      >
        <ZoomOut className="h-3.5 w-3.5" />
      </button>

      {/* Fit view */}
      <button
        type="button"
        title="Fit whole project to view"
        onClick={onFitView}
        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </button>

      <div className="h-4 w-px bg-slate-700/60" />

      {/* Minimap toggle */}
      <button
        type="button"
        title={showMinimap ? 'Hide Minimap' : 'Show Minimap'}
        onClick={onToggleMinimap}
        className={`flex items-center gap-1 px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
          showMinimap
            ? 'bg-cyan-950/80 text-cyan-400 border-cyan-800'
            : 'bg-slate-800/60 text-slate-400 border-slate-700/50 hover:text-slate-200'
        }`}
      >
        <MapPin className="h-3.5 w-3.5" />
        <span className="text-[11px] font-medium">Minimap</span>
      </button>
    </div>
  );
};
