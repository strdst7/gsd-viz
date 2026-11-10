import {
  Network,
  LayoutGrid,
  Kanban,
  Calendar,
  Users,
  FolderTree,
  ListFilter,
  Globe,
  Sparkles,
} from 'lucide-react';

export type ViewMode = 'graph' | 'macro' | 'grid' | 'kanban' | 'gantt' | 'workload' | 'tree' | 'list' | '3d';

export interface ViewModeTabsProps {
  activeView: ViewMode;
  onViewChange: (mode: ViewMode) => void;
  className?: string;
}

interface TabItem {
  id: ViewMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabItem[] = [
  { id: 'graph', label: '2D Graph', icon: Network },
  { id: '3d', label: '3D Universe', icon: Sparkles },
  { id: 'macro', label: 'Macro DAG', icon: Globe },
  { id: 'grid', label: 'Grid View', icon: LayoutGrid },
  { id: 'tree', label: 'Tree View', icon: FolderTree },
  { id: 'list', label: 'List View', icon: ListFilter },
  { id: 'kanban', label: 'Kanban', icon: Kanban },
  { id: 'gantt', label: 'Gantt Timeline', icon: Calendar },
  { id: 'workload', label: 'Workload Matrix', icon: Users },
];

export const ViewModeTabs: React.FC<ViewModeTabsProps> = ({
  activeView,
  onViewChange,
  className = '',
}) => {
  return (
    <div
      role="tablist"
      aria-label="View Mode Navigation"
      className={`inline-flex items-center rounded-xl bg-slate-900 border border-slate-800 p-1 text-xs gap-1 shadow-inner ${className}`}
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeView === tab.id;

        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            tabIndex={0}
            type="button"
            onClick={() => onViewChange(tab.id)}
            className={`
              inline-flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-all duration-150 cursor-pointer select-none
              ${
                isActive
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-md ring-1 ring-cyan-400/50'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }
            `}
          >
            <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};
