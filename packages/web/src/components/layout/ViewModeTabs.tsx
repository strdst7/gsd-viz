import React from 'react';
import {
  Layers,
  Network,
  Sparkles,
  Globe,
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
  | 'flight';

export interface ViewModeTabsProps {
  activeView: ViewMode;
  onViewChange: (mode: ViewMode) => void;
  className?: string;
}

interface TabItem {
  id: ViewMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const TABS: TabItem[] = [
  { id: 'fleet', label: 'Fleet Hub', icon: Layers },
  { id: 'graph', label: '2D Graph', icon: Network },
  { id: '3d', label: '3D Cosmos', icon: Sparkles },
  { id: 'macro', label: 'Macro DAG', icon: Globe },
  { id: 'flight', label: 'Flight Recorder', icon: Activity },
  { id: 'grid', label: 'Grid View', icon: LayoutGrid },
  { id: 'kanban', label: 'Kanban', icon: Kanban },
  { id: 'gantt', label: 'Gantt Timeline', icon: Calendar },
  { id: 'workload', label: 'Workload', icon: Users },
  { id: 'tree', label: 'Tree', icon: FolderTree },
  { id: 'list', label: 'List', icon: ListFilter },
];

export const ViewModeTabs: React.FC<ViewModeTabsProps> = ({
  activeView,
  onViewChange,
  className = '',
}) => {
  const handleTabClick = (id: ViewMode) => {
    playTelemetrySound('nav');
    onViewChange(id);
  };

  return (
    <nav
      role="tablist"
      aria-label="View Mode Navigation"
      className={`h-8 min-h-[32px] max-h-8 flex items-center select-none overflow-x-auto px-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] ${className}`}
    >
      <div className="flex items-center space-x-1.5 min-w-max h-8">
        {TABS.map((tab) => {
          const isActive = activeView === tab.id;
          return (
            <PolygonTab
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              active={isActive}
              icon={tab.icon}
              badge={tab.badge}
              cutSize={6}
              onClick={() => handleTabClick(tab.id)}
            >
              <span>{tab.label}</span>
            </PolygonTab>
          );
        })}
      </div>
    </nav>
  );
};
