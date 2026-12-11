import React, { useState, useEffect } from 'react';
import {
  Layers,
  LayoutGrid,
  FolderTree,
  ListFilter,
  Kanban,
  Calendar,
  Users,
  Activity,
} from 'lucide-react';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { PolygonTab } from '../ui/morph/PolygonTab.tsx';
import { GraphPluginRegistry } from '../graph/plugins/registry.ts';
import { registerDefaultGraphPlugins } from '../graph/plugins/init.ts';
import type { IGraphPlugin } from '../graph/plugins/types.ts';

// Initialize default graph plugins
registerDefaultGraphPlugins();

export type ViewMode =
  | 'fleet'
  | 'graph'
  | 'macro'
  | 'grid'
  | 'kanban'
  | 'gantt'
  | 'workload'
  | 'tree'
  | 'list'
  | '3d'
  | 'flight'
  | string;

export interface ViewModeTabsProps {
  activeView: ViewMode;
  onViewChange: (mode: ViewMode) => void;
  className?: string;
}

interface StaticTabItem {
  id: ViewMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const STATIC_PREFIX_TABS: StaticTabItem[] = [
  { id: 'fleet', label: 'Fleet Hub', icon: Layers },
];

const STATIC_SUFFIX_TABS: StaticTabItem[] = [
  { id: 'flight', label: 'Flight Recorder', icon: Activity },
  { id: 'grid', label: 'Grid View', icon: LayoutGrid },
  { id: 'kanban', label: 'Kanban', icon: Kanban },
  { id: 'gantt', label: 'Gantt Timeline', icon: Calendar },
  { id: 'workload', label: 'Workload', icon: Users },
  { id: 'tree', label: 'Tree', icon: FolderTree },
  { id: 'list', label: 'List', icon: ListFilter },
];

export const TABS: StaticTabItem[] = [
  ...STATIC_PREFIX_TABS,
  { id: 'graph', label: '2D Graph', icon: Layers },
  { id: '3d', label: '3D Cosmos', icon: Layers },
  { id: 'macro', label: 'Macro DAG', icon: Layers },
  ...STATIC_SUFFIX_TABS,
];

export const ViewModeTabs: React.FC<ViewModeTabsProps> = ({
  activeView,
  onViewChange,
  className = '',
}) => {
  const [graphPlugins, setGraphPlugins] = useState<IGraphPlugin[]>(() =>
    GraphPluginRegistry.getAll()
  );

  useEffect(() => {
    return GraphPluginRegistry.subscribe((updated) => {
      setGraphPlugins(updated);
    });
  }, []);

  const handleTabClick = (id: ViewMode) => {
    playTelemetrySound('click');
    onViewChange(id);
  };

  // Build combined tab list: Fleet Hub -> Registered Graph Plugins -> Standard Temporal Views
  const allTabs: StaticTabItem[] = [
    ...STATIC_PREFIX_TABS,
    ...graphPlugins.map((plugin) => ({
      id: plugin.id === 'cosmos' ? '3d' : plugin.id,
      label: plugin.label,
      icon: plugin.icon,
    })),
    ...STATIC_SUFFIX_TABS,
  ];

  return (
    <nav
      aria-label="View Navigation Tabs"
      className={`flex items-center space-x-1 overflow-x-auto scrollbar-none py-1 px-2 select-none h-8 min-h-[32px] max-h-8 ${className}`}
    >
      {allTabs.map((tab) => {
        const isActive = activeView === tab.id;
        const Icon = tab.icon;

        return (
          <PolygonTab
            key={tab.id}
            variant="parallelogram"
            isActive={isActive}
            onClick={() => handleTabClick(tab.id)}
            className="text-xs font-medium cursor-pointer"
          >
            <div className="flex items-center space-x-1.5 px-3 py-1.5">
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
              {tab.badge && (
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse ml-1" />
              )}
            </div>
          </PolygonTab>
        );
      })}
    </nav>
  );
};
