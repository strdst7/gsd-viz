import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Copy,
  Check,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Circle,
  FileText,
} from 'lucide-react';
import { useProjectStore } from '../../../store/project-store.ts';
import {
  flattenProjectPlans,
  filterAndSortPlans,
  type FlatPlanItem,
  type ListFilterCriteria,
  type ListSortCriteria,
} from './filter-engine.ts';
import type { Status } from '@gsd-viz/shared';

const STATUS_OPTIONS: { id: Status | 'all'; label: string }[] = [
  { id: 'all', label: 'All Statuses' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'blocked', label: 'Blocked' },
  { id: 'pending', label: 'Pending' },
  { id: 'planned', label: 'Planned' },
];

export const ProjectListView: React.FC = () => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const openDocument = useProjectStore((s) => s.openDocument);
  const simulatedPlanStatuses = useProjectStore((s) => s.simulatedPlanStatuses);
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<Status | 'all'>('all');
  const [selectedWave, setSelectedWave] = useState<number | 'all'>('all');
  const [selectedPhase, setSelectedPhase] = useState<string | 'all'>('all');

  // Sort state
  const [sortField, setSortField] = useState<ListSortCriteria['field']>('id');
  const [sortOrder, setSortOrder] = useState<ListSortCriteria['order']>('asc');

  // Copy feedback state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Flatten plans with simulated statuses applied
  const flattenedPlans = useMemo(() => {
    const raw = flattenProjectPlans(projectSnapshot);
    return raw.map((item) => {
      const simulated = simulatedPlanStatuses[item.id];
      if (simulated) {
        return { ...item, status: simulated };
      }
      return item;
    });
  }, [projectSnapshot, simulatedPlanStatuses]);

  // Extract distinct wave numbers and phase options for filters
  const distinctWaves = useMemo(() => {
    const set = new Set<number>();
    flattenedPlans.forEach((p) => set.add(p.wave));
    return Array.from(set).sort((a, b) => a - b);
  }, [flattenedPlans]);

  const phaseOptions = useMemo(() => {
    if (!projectSnapshot?.phases) return [];
    return projectSnapshot.phases.map((p) => ({
      id: p.slug || String(p.number),
      name: `Phase ${String(p.number).padStart(2, '0')}: ${p.name}`,
    }));
  }, [projectSnapshot?.phases]);

  // Filter & sort
  const filteredAndSortedPlans = useMemo(() => {
    const filter: ListFilterCriteria = {
      status: selectedStatus,
      wave: selectedWave,
      phaseId: selectedPhase,
      searchQuery,
    };
    const sort: ListSortCriteria = {
      field: sortField,
      order: sortOrder,
    };
    return filterAndSortPlans(flattenedPlans, filter, sort);
  }, [flattenedPlans, selectedStatus, selectedWave, selectedPhase, searchQuery, sortField, sortOrder]);

  const handleSortToggle = (field: ListSortCriteria['field']) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(id).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  };

  const getSortIcon = (field: ListSortCriteria['field']) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3 w-3 text-slate-500 opacity-60" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-cyan-400" />
    ) : (
      <ArrowDown className="h-3 w-3 text-cyan-400" />
    );
  };

  const getStatusBadge = (status: Status) => {
    switch (status) {
      case 'completed':
        return {
          icon: CheckCircle2,
          className: 'bg-emerald-950/70 border-emerald-800/80 text-emerald-400',
        };
      case 'in-progress':
        return {
          icon: Clock,
          className: 'bg-cyan-950/70 border-cyan-800/80 text-cyan-400 animate-pulse',
        };
      case 'blocked':
        return {
          icon: AlertCircle,
          className: 'bg-rose-950/70 border-rose-800/80 text-rose-400',
        };
      case 'pending':
        return {
          icon: Circle,
          className: 'bg-amber-950/70 border-amber-800/80 text-amber-400',
        };
      case 'planned':
      default:
        return {
          icon: Circle,
          className: 'bg-slate-800/80 border-slate-700/80 text-slate-400',
        };
    }
  };

  return (
    <div className={`space-y-4 ${isWipeout ? 'bg-[#f7f9fb] text-black' : ''}`}>
      {/* Search and Facet Bar */}
      <div
        className={`p-4 space-y-3 shadow-sm ${
          isWipeout
            ? 'bg-white border-2 border-black rounded-none'
            : 'rounded-xl border border-slate-800 bg-slate-900/60'
        }`}
      >
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search query box */}
          <div className="relative flex-1">
            <Search className={`absolute left-3 top-2.5 h-4 w-4 ${isWipeout ? 'text-neutral-500' : 'text-slate-500'}`} />
            <input
              type="text"
              placeholder="Search plans, tasks, or phase names..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full text-xs pl-9 pr-3 py-1.5 focus:outline-none ${
                isWipeout
                  ? 'bg-neutral-100 border-2 border-black text-black placeholder-neutral-500 font-mono-tech uppercase focus:border-[#ff001e]'
                  : 'bg-slate-950 border border-slate-800 rounded-lg text-white placeholder-slate-500 focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/50'
              }`}
            />
          </div>

          {/* Phase Filter dropdown */}
          <div className="flex items-center gap-2">
            <span className={`text-xs flex items-center gap-1 ${isWipeout ? 'text-black font-bold font-mono-tech' : 'text-slate-400'}`}>
              <Filter className={`h-3 w-3 ${isWipeout ? 'text-[#ff001e]' : ''}`} /> Phase:
            </span>
            <select
              value={selectedPhase}
              onChange={(e) => setSelectedPhase(e.target.value)}
              className={`text-xs px-2.5 py-1.5 focus:outline-none ${
                isWipeout
                  ? 'bg-neutral-100 border-2 border-black text-black font-bold font-mono-tech'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 rounded-lg focus:border-cyan-500/80'
              }`}
            >
              <option value="all">All Phases</option>
              {phaseOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Facet Chips: Status & Waves */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pt-1 border-t ${
            isWipeout ? 'border-neutral-200' : 'border-slate-800/60'
          }`}
        >
          {/* Status chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[11px] uppercase font-semibold mr-1 ${isWipeout ? 'text-neutral-600 font-mono-tech' : 'text-slate-400'}`}>
              Status:
            </span>
            {STATUS_OPTIONS.map((opt) => {
              const isActive = selectedStatus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedStatus(opt.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    isActive
                      ? isWipeout
                        ? 'bg-black text-white font-bold'
                        : 'rounded-full bg-cyan-500 text-slate-950 font-bold shadow-sm'
                      : isWipeout
                      ? 'bg-neutral-100 border border-neutral-300 text-black hover:border-black'
                      : 'rounded-full bg-slate-800/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Wave chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400 uppercase font-semibold mr-1">Wave:</span>
            <button
              type="button"
              onClick={() => setSelectedWave('all')}
              className={`px-2 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                selectedWave === 'all'
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            {distinctWaves.map((wave) => {
              const isActive = selectedWave === wave;
              return (
                <button
                  key={wave}
                  type="button"
                  onClick={() => setSelectedWave(wave)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  W{wave}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Result Count and Sort Indicator */}
      <div className="flex items-center justify-between text-xs text-slate-400 px-1">
        <span>
          Showing <span className="text-white font-mono">{filteredAndSortedPlans.length}</span> of{' '}
          <span className="text-slate-300 font-mono">{flattenedPlans.length}</span> plans
        </span>
        <span className="font-mono text-[11px]">
          Sorted by <span className="text-cyan-400 capitalize">{sortField}</span> ({sortOrder})
        </span>
      </div>

      {/* Dense Tabular List View */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-inner">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400 uppercase tracking-wider font-semibold text-[11px]">
                <th
                  onClick={() => handleSortToggle('id')}
                  className="py-3 px-4 cursor-pointer hover:text-white transition select-none w-28"
                >
                  <div className="flex items-center gap-1.5">
                    <span>ID</span>
                    {getSortIcon('id')}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('title')}
                  className="py-3 px-4 cursor-pointer hover:text-white transition select-none min-w-[240px]"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Objective / Title</span>
                    {getSortIcon('title')}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('phase')}
                  className="py-3 px-4 cursor-pointer hover:text-white transition select-none w-44"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Phase</span>
                    {getSortIcon('phase')}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('wave')}
                  className="py-3 px-3 cursor-pointer hover:text-white transition select-none w-20 text-center"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Wave</span>
                    {getSortIcon('wave')}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('tasks')}
                  className="py-3 px-4 cursor-pointer hover:text-white transition select-none w-32 text-center"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Tasks</span>
                    {getSortIcon('tasks')}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('status')}
                  className="py-3 px-4 cursor-pointer hover:text-white transition select-none w-32 text-center"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Status</span>
                    {getSortIcon('status')}
                  </div>
                </th>
                <th className="py-3 px-4 text-right w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredAndSortedPlans.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 italic">
                    No plans match the selected filters or search query.
                  </td>
                </tr>
              ) : (
                filteredAndSortedPlans.map((plan: FlatPlanItem) => {
                  const badge = getStatusBadge(plan.status);
                  const BadgeIcon = badge.icon;
                  const percent =
                    plan.tasksCount > 0
                      ? Math.round((plan.completedTasksCount / plan.tasksCount) * 100)
                      : 0;

                  return (
                    <tr
                      key={plan.id}
                      onClick={() => openDocument(plan.documentPath)}
                      className="hover:bg-slate-900/60 transition cursor-pointer group"
                    >
                      {/* ID */}
                      <td className="py-2.5 px-4 font-mono font-bold text-cyan-400 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-slate-500 group-hover:text-cyan-400 transition" />
                          <span>{plan.id}</span>
                        </div>
                      </td>

                      {/* Title */}
                      <td className="py-2.5 px-4 font-medium text-slate-200">
                        <div className="truncate max-w-md group-hover:text-cyan-300 transition" title={plan.title}>
                          {plan.title}
                        </div>
                      </td>

                      {/* Phase */}
                      <td className="py-2.5 px-4 text-slate-300 whitespace-nowrap">
                        <span className="text-xs text-slate-400 font-mono">
                          P{String(plan.phaseNumber).padStart(2, '0')} ·{' '}
                        </span>
                        <span className="text-xs">{plan.phaseName}</span>
                      </td>

                      {/* Wave */}
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 border border-slate-700/60">
                          W{plan.wave}
                        </span>
                      </td>

                      {/* Tasks Progress */}
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-cyan-500 h-1.5 rounded-full"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-400">
                            {plan.completedTasksCount}/{plan.tasksCount}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${badge.className}`}
                        >
                          <BadgeIcon className="h-2.5 w-2.5" />
                          <span className="capitalize">{plan.status}</span>
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={(e) => handleCopyId(e, plan.id)}
                            title="Copy Plan ID"
                            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                          >
                            {copiedId === plan.id ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDocument(plan.documentPath);
                            }}
                            title="Open in Markdown Drawer"
                            className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition cursor-pointer"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
