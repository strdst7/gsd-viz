import React, { useState, useMemo } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { FleetProjectCard } from './FleetProjectCard.tsx';
import { WorkspaceScanModal } from './WorkspaceScanModal.tsx';
import { WipeoutCutBox } from '../wipeout/WipeoutCutBox.tsx';
import { DashedProgressBar } from '../wipeout/DashedProgressBar.tsx';
import { TechBorderCorners } from '../wipeout/TechBorderCorners.tsx';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import {
  FolderSearch,
  Radar,
  Activity,
  Layers,
  Search,
  CheckCircle2,
  Filter,
} from 'lucide-react';

export interface FleetOverviewProps {
  className?: string;
}

export type StatusFilterOption = 'ALL' | 'ACTIVE' | 'COMPLETE';

function normalizePath(p: string | null | undefined): string {
  if (!p) return '';
  return p.replace(/\\/g, '/').toLowerCase().replace(/\/+$/, '');
}

export const FleetOverview: React.FC<FleetOverviewProps> = ({ className = '' }) => {
  const discoveredProjects = useProjectStore((s) => s.discoveredProjects);
  const activeProjectRoot = useProjectStore((s) => s.activeProjectRoot);
  const setIsScanModalOpen = useProjectStore((s) => s.setIsScanModalOpen);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterOption>('ALL');

  // Currently active project details
  const activeProject = useMemo(() => {
    return discoveredProjects.find(
      (p) => normalizePath(p.path) === normalizePath(activeProjectRoot)
    );
  }, [discoveredProjects, activeProjectRoot]);

  // Compute average progress across fleet
  const averageProgress = useMemo(() => {
    if (discoveredProjects.length === 0) return 0;
    const total = discoveredProjects.reduce(
      (acc, curr) => acc + (curr.progress?.percent || 0),
      0
    );
    return Math.round(total / discoveredProjects.length);
  }, [discoveredProjects]);

  // Filter projects by search query and status filter
  const filteredProjects = useMemo(() => {
    return discoveredProjects.filter((project) => {
      // Status filter
      if (statusFilter === 'ACTIVE') {
        const isExecuting =
          project.status === 'active' ||
          project.status === 'executing' ||
          project.status === 'in-progress';
        if (!isExecuting) return false;
      } else if (statusFilter === 'COMPLETE') {
        const isComplete =
          project.status === 'complete' ||
          project.status === 'completed' ||
          (project.progress?.percent || 0) >= 100;
        if (!isComplete) return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = project.name.toLowerCase().includes(q);
        const pathMatch = project.path.toLowerCase().includes(q);
        const milestoneMatch = project.milestone?.toLowerCase().includes(q);
        if (!nameMatch && !pathMatch && !milestoneMatch) {
          return false;
        }
      }

      return true;
    });
  }, [discoveredProjects, statusFilter, searchQuery]);

  const handleOpenScanner = () => {
    playTelemetrySound('nav');
    setIsScanModalOpen(true);
  };

  return (
    <div className={`flex flex-col flex-1 h-full min-h-0 overflow-y-auto pr-1 space-y-4 ${className}`}>
      {/* Top HUD Metrics Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 flex-shrink-0">
        {/* Metric 1: Fleet Count */}
        <div className="bg-white border-2 border-black p-3.5 relative tech-border-corners shadow-sm">
          <TechBorderCorners />
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase text-neutral-500 font-mono-tech">
            <span className="flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-neutral-700" />
              <span>■ FLEET VESSELS</span>
            </span>
            <span className="text-black font-mono-tech text-xs font-bold">TOTAL SECTORS</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="font-condensed font-black text-3xl tracking-tight text-black">
              {discoveredProjects.length}{' '}
              <span className="text-sm font-semibold text-neutral-500">REPOSITORIES</span>
            </div>
            <div className="text-xs font-bold text-emerald-600 font-mono-tech flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>ONLINE</span>
            </div>
          </div>
          <div className="mt-2.5 border-t border-neutral-200 pt-1 flex justify-between text-[10px] font-mono-tech text-neutral-600">
            <span>REGISTERED GSD WORKSPACES</span>
            <span className="font-bold text-black">{filteredProjects.length} VISIBLE</span>
          </div>
        </div>

        {/* Metric 2: Active Sector */}
        <div className="bg-white border-2 border-black p-3.5 relative tech-border-corners shadow-sm">
          <TechBorderCorners />
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase text-neutral-500 font-mono-tech">
            <span className="flex items-center space-x-1.5">
              <Activity className="w-3.5 h-3.5 text-[#ff001e]" />
              <span>■ ACTIVE SECTOR</span>
            </span>
            <span className="text-[#ff001e] font-mono-tech text-xs font-bold animate-pulse">
              LIVE CONTEXT
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="font-condensed font-black text-2xl tracking-tight text-black truncate max-w-[220px]">
              {activeProject?.name || 'LOCAL WORKSPACE'}
            </div>
            <span className="text-xs font-mono-tech font-bold uppercase bg-neutral-100 border border-neutral-300 px-2 py-0.5 rounded">
              {activeProject?.milestone || 'CURRENT'}
            </span>
          </div>
          <div className="mt-2.5 border-t border-neutral-200 pt-1 truncate text-[10px] font-mono-tech text-neutral-600" title={activeProjectRoot || ''}>
            ROOT: {activeProjectRoot || 'ACTIVE TARGET RUNTIME'}
          </div>
        </div>

        {/* Metric 3: Fleet Average Progress */}
        <div className="bg-white border-2 border-black p-3.5 relative tech-border-corners shadow-sm">
          <TechBorderCorners />
          <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase text-neutral-500 font-mono-tech">
            <span className="flex items-center space-x-1.5">
              <Radar className="w-3.5 h-3.5 text-neutral-700" />
              <span>■ FLEET COMPLETION</span>
            </span>
            <span className="text-black font-mono-tech text-xs font-bold">{averageProgress}% AVG</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div className="font-condensed font-black text-3xl tracking-tight text-black">
              {averageProgress}%{' '}
              <span className="text-sm font-semibold text-neutral-500">VELOCITY</span>
            </div>
            <div className="text-xs font-bold text-neutral-700 font-mono-tech">
              OVERALL SCORE
            </div>
          </div>
          <div className="mt-2.5 border-t border-neutral-200 pt-1.5">
            <DashedProgressBar
              percentage={averageProgress}
              segments={12}
              height={8}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Control Bar: Filters, Search, Scan Sector Action */}
      <div className="bg-white border-2 border-black p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-sm flex-shrink-0">
        {/* Status Filter Pills */}
        <div className="flex items-center space-x-1.5">
          <span className="text-[10px] font-mono-tech font-bold uppercase text-neutral-500 mr-1 hidden lg:inline">
            <Filter className="w-3.5 h-3.5 inline mr-1" />
            FILTER:
          </span>
          {(['ALL', 'ACTIVE', 'COMPLETE'] as StatusFilterOption[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                setStatusFilter(opt);
              }}
              className={`px-3 py-1 text-xs font-mono-tech font-bold uppercase tracking-wider transition-colors border ${
                statusFilter === opt
                  ? 'bg-black text-white border-black'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 border-neutral-300'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        {/* Search Input & Scan Action */}
        <div className="flex items-center space-x-2.5">
          <div className="relative flex-1 sm:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="SEARCH FLEET (NAME, PATH)..."
              className="w-full bg-neutral-100 border border-neutral-400 text-xs font-mono-tech px-2.5 py-1.5 pr-8 rounded focus:outline-none focus:border-black uppercase text-black"
            />
            <Search className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-neutral-400 pointer-events-none" />
          </div>

          <WipeoutCutBox
            as="button"
            variant="default"
            cutSize={8}
            onClick={handleOpenScanner}
            className="px-4 py-1.5 text-xs font-mono-tech font-bold uppercase tracking-wider flex items-center space-x-2 shrink-0 cursor-pointer"
          >
            <FolderSearch className="w-4 h-4 text-[#ff001e]" />
            <span>SCAN SECTORS</span>
          </WipeoutCutBox>
        </div>
      </div>

      {/* Fleet Grid */}
      <div className="flex-1 min-h-[300px]">
        {filteredProjects.length === 0 ? (
          <div className="bg-white border-2 border-black p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
            <div className="w-16 h-16 rounded-full bg-neutral-100 border-2 border-neutral-300 flex items-center justify-center text-neutral-400">
              <Radar className="w-8 h-8 animate-spin" style={{ animationDuration: '6s' }} />
            </div>
            <div>
              <h4 className="font-condensed font-black text-xl uppercase tracking-wider text-black">
                NO SECTORS DISCOVERED
              </h4>
              <p className="text-xs font-mono-tech text-neutral-500 mt-1 max-w-md">
                No GSD projects match your search criteria or the fleet register is unindexed. Initiate a workspace scan to index repositories.
              </p>
            </div>
            <WipeoutCutBox
              as="button"
              variant="default"
              cutSize={8}
              onClick={handleOpenScanner}
              className="px-5 py-2 text-xs font-mono-tech font-bold uppercase tracking-wider flex items-center space-x-2 cursor-pointer"
            >
              <FolderSearch className="w-4 h-4 text-[#ff001e]" />
              <span>INITIATE WORKSPACE SCAN</span>
            </WipeoutCutBox>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((project) => (
              <FleetProjectCard key={project.path || project.id} project={project} />
            ))}
          </div>
        )}
      </div>

      {/* Global WorkspaceScanModal */}
      <WorkspaceScanModal />
    </div>
  );
};
