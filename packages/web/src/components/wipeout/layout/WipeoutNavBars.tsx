import React from 'react';
import type { ViewMode } from '../../layout/ViewModeTabs.tsx';
import { playTelemetrySound } from '../telemetry-sound.ts';
import { WipeoutCutBox } from '../WipeoutCutBox.tsx';
import { useProjectStore } from '../../../store/project-store.ts';

export interface WipeoutNavTab {
  id: ViewMode;
  label: string;
}

export const WIPEOUT_PRIMARY_TABS: WipeoutNavTab[] = [
  { id: 'grid', label: 'FLEET OVERVIEW' },
  { id: 'graph', label: '2D GRAPH' },
  { id: '3d', label: '3D UNIVERSE' },
  { id: 'macro', label: 'MACRO DAG' },
  { id: 'kanban', label: 'KANBAN' },
  { id: 'gantt', label: 'GANTT' },
  { id: 'workload', label: 'WORKLOAD' },
  { id: 'tree', label: 'PROJECT TREE' },
];

export interface WipeoutNavBarsProps {
  activeView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  activeFilter?: string;
  onFilterChange?: (filter: string) => void;
  packetCount?: number | string;
  className?: string;
}

export const WipeoutNavBars: React.FC<WipeoutNavBarsProps> = ({
  activeView,
  onViewChange,
  activeFilter = 'ALL WAVES',
  onFilterChange,
  packetCount = '1,477,729',
  className = '',
}) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isDark = activeTheme === 'wipeout_dark';

  const handleTabClick = (viewId: ViewMode) => {
    playTelemetrySound('nav');
    onViewChange(viewId);
  };

  const handleFilterClick = (filter: string) => {
    playTelemetrySound('click');
    if (onFilterChange) {
      onFilterChange(filter);
    }
  };

  const activeTabLabel =
    WIPEOUT_PRIMARY_TABS.find((t) => t.id === activeView)?.label || 'MANAGEMENT MATRIX';

  return (
    <div className={`w-full select-none ${className}`}>
      {/* Primary Navigation Bar (Chamfered Tabs) */}
      <nav
        className={`bg-black pt-1 px-4 md:px-8 border-t ${
          isDark ? 'border-neutral-700' : 'border-neutral-800'
        }`}
        role="navigation"
        aria-label="Wipeout Primary Views"
      >
        <div className="max-w-[1720px] mx-auto flex flex-wrap items-center gap-2 text-white font-condensed font-black tracking-wider text-base md:text-lg">
          {WIPEOUT_PRIMARY_TABS.map((tab) => {
            const isActive = activeView === tab.id;
            return (
              <WipeoutCutBox
                key={tab.id}
                as="button"
                cutCorner="bottom-right"
                onClick={() => handleTabClick(tab.id)}
                className={`px-4 md:px-5 py-2 flex items-center space-x-2 cursor-pointer font-condensed font-black uppercase tracking-wider text-sm md:text-base ${
                  isActive
                    ? 'active-cut-box bg-[#ff001e] text-white shadow-[0_4px_12px_rgba(255,0,30,0.35)]'
                    : 'bg-black text-gray-200 hover:text-white'
                }`}
                aria-selected={isActive}
              >
                <span className="text-xs">▶</span>
                <span>{tab.label}</span>
              </WipeoutCutBox>
            );
          })}

          {/* Right Status Annotation */}
          <div className="ml-auto text-xs font-mono-tech text-gray-400 hidden xl:flex items-center space-x-3 pr-2">
            <span>
              STREAM: <strong className="text-white">ACTIVE</strong>
            </span>
            <span className="text-[#ff001e]">●</span>
            <span>
              STATUS: <strong className="text-white">MONITORING</strong>
            </span>
          </div>
        </div>
      </nav>

      {/* Secondary Filter / Sub-Bar */}
      <div
        className={`py-2 px-4 md:px-8 transition-colors ${
          isDark
            ? 'bg-[#12141a] border-b-2 border-white text-white'
            : 'bg-[#e4e7eb] border-b-2 border-black text-[#111]'
        }`}
      >
        <div className="max-w-[1720px] mx-auto flex flex-wrap items-center justify-between gap-3 text-sm">
          {/* Left: View Badge + Secondary Filters */}
          <div className="flex items-center space-x-2 flex-wrap gap-y-2">
            {/* View Badge */}
            <div
              className={`wo-cut-box font-condensed font-extrabold px-3 py-1.5 text-sm tracking-wider flex items-center space-x-2 ${
                isDark ? 'bg-white text-black' : 'bg-black text-white'
              }`}
            >
              <span className="text-xs">▶</span>
              <span>VIEW</span>
            </div>

            {/* Current Active Subview Label */}
            <div className="wo-cut-box active-cut-box bg-[#ff001e] text-white font-condensed font-black px-4 py-1.5 text-sm tracking-widest uppercase flex items-center space-x-2 shadow-[0_4px_12px_rgba(255,0,30,0.35)]">
              <span className="text-xs">▶</span>
              <span>{activeTabLabel}</span>
            </div>

            {/* Secondary Filter Pills */}
            <div
              className={`flex items-center space-x-1 ml-2 p-0.5 rounded border font-condensed font-bold text-xs ${
                isDark
                  ? 'bg-[#1a1d26] border-neutral-700'
                  : 'bg-gray-200 border-gray-300'
              }`}
            >
              {['ALL WAVES', 'IN PROGRESS', 'CRITICAL PATH', 'EXPANDED'].map((filter) => {
                const isSelected = activeFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => handleFilterClick(filter)}
                    className={`px-3 py-1 rounded transition-colors uppercase ${
                      isSelected
                        ? isDark
                          ? 'bg-white text-black font-extrabold'
                          : 'bg-black text-white font-extrabold'
                        : isDark
                          ? 'text-gray-300 hover:text-white hover:bg-neutral-800'
                          : 'text-gray-700 hover:text-black hover:bg-gray-300'
                    }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Telemetry Packets Readout */}
          <div
            className={`flex items-center space-x-4 font-mono-tech text-xs ${
              isDark ? 'text-gray-400' : 'text-gray-600'
            }`}
          >
            <div className="flex items-center space-x-1">
              <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>
                {packetCount}
              </span>
              <span>DATA PACKETS LOGGED</span>
            </div>
            <span className={isDark ? 'text-neutral-600' : 'text-gray-400'}>|</span>
            <div className="text-[11px] font-bold text-[#ff001e] uppercase">
              AUTO-SYNC 100Hz
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
