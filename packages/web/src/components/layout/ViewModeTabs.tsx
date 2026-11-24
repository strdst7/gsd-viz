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
} from 'lucide-react';
import { useProjectStore } from '../../store/project-store.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { WipeoutCutBox } from '../wipeout/WipeoutCutBox.tsx';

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
  | '3d';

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

export const TABS: TabItem[] = [
  { id: 'fleet', label: 'Fleet Hub', icon: Layers },
  { id: 'graph', label: '2D Graph', icon: Network },
  { id: '3d', label: '3D Cosmos', icon: Sparkles },
  { id: 'macro', label: 'Macro DAG', icon: Globe },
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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isGeometric =
    activeTheme === 'wipeout' ||
    activeTheme === 'wipeout_light' ||
    activeTheme === 'wipeout_dark';

  const isDark =
    activeTheme === 'wipeout_dark' ||
    activeTheme === 'obsidian' ||
    activeTheme === 'cyberpunk' ||
    activeTheme === 'blueprint' ||
    activeTheme === 'terminal';

  const handleTabClick = (id: ViewMode) => {
    playTelemetrySound('nav');
    onViewChange(id);
  };

  // Geometric layout (Wipeout & Future CAD / Tokyo themes)
  if (isGeometric) {
    const isWipeoutDark = activeTheme === 'wipeout_dark';
    return (
      <nav
        aria-label="Geometric View Mode Navigation"
        className={`w-full border-b select-none overflow-x-auto py-1 px-4 ${
          isWipeoutDark
            ? 'bg-[#0f1118] border-white/20 text-white'
            : 'bg-white border-black/20 text-black'
        } ${className}`}
      >
        <div className="flex items-center space-x-1.5 min-w-max">
          {TABS.map((tab) => {
            const isActive = activeView === tab.id;
            return (
              <WipeoutCutBox
                key={tab.id}
                as="button"
                cutSize={6}
                inverted={isActive}
                borderWidth={isActive ? 2 : 1}
                onClick={() => handleTabClick(tab.id)}
                className={`px-3 py-1 text-xs font-condensed font-bold tracking-wider uppercase transition-all cursor-pointer ${
                  isActive
                    ? isWipeoutDark
                      ? 'bg-white text-black border-white shadow-md'
                      : 'bg-black text-white border-black shadow-md'
                    : isWipeoutDark
                    ? 'hover:bg-white/10 text-gray-300 border-white/20'
                    : 'hover:bg-black/10 text-gray-700 border-black/20'
                }`}
              >
                <span className="flex items-center space-x-1.5">
                  <tab.icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </span>
              </WipeoutCutBox>
            );
          })}
        </div>
      </nav>
    );
  }

  // Standard multi-theme tabbar
  return (
    <div
      role="tablist"
      aria-label="View Mode Navigation"
      className={`inline-flex items-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1 text-xs gap-1 shadow-inner select-none ${className}`}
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
            onClick={() => handleTabClick(tab.id)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer outline-none ${
              isActive
                ? 'bg-[var(--accent-primary)] text-white shadow-sm font-semibold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};
