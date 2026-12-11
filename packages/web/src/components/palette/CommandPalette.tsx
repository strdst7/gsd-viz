import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import {
  buildSearchIndex,
  searchItems,
  type SearchItem,
  type SearchCategory,
} from './search-engine.ts';
import {
  fetchActionRecommendations,
  type ActionItem,
} from '../../lib/actions-api.ts';
import { PayloadPreviewModal } from './PayloadPreviewModal.tsx';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { ChamferCard } from '../ui/morph/index.ts';
import {
  Search,
  Folder,
  FileText,
  CheckSquare,
  Shield,
  BookOpen,
  X,
  CornerDownLeft,
  Terminal,
  Zap,
  SlidersHorizontal,
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_ICONS: Record<SearchCategory, React.ComponentType<{ className?: string }>> = {
  phase: Folder,
  plan: FileText,
  task: CheckSquare,
  requirement: Shield,
  document: BookOpen,
};

const CATEGORY_COLORS: Record<SearchCategory, string> = {
  phase: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
  plan: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
  task: 'text-cyan-400 bg-cyan-950/40 border-cyan-800/50',
  requirement: 'text-amber-400 bg-amber-950/40 border-amber-800/50',
  document: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [selectedActionForPreview, setSelectedActionForPreview] = useState<ActionItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const selectPhase = useProjectStore((s) => s.selectPhase);
  const openDocument = useProjectStore((s) => s.openDocument);
  const setIsExportModalOpen = useProjectStore((s) => s.setIsExportModalOpen);

  // Load Action Recommendations
  useEffect(() => {
    if (isOpen) {
      fetchActionRecommendations()
        .then((res) => {
          const combined = [...(res.recommended || []), ...(res.available || [])];
          setActions(combined);
        })
        .catch(() => {});
    }
  }, [isOpen]);

  // Build in-memory index from snapshot
  const searchIndex = useMemo(() => {
    return buildSearchIndex(projectSnapshot);
  }, [projectSnapshot]);

  // Compute matching results
  const documentResults = useMemo(() => {
    return searchItems(searchIndex, query, 30);
  }, [searchIndex, query]);

  // Built-in Static Actions (e.g. Export Standalone HTML Report per EXPO-01, D-02)
  const builtInActions = useMemo<ActionItem[]>(() => {
    return [
      {
        id: 'export-standalone-report',
        title: 'Export Standalone HTML Report',
        description: 'Generate zero-dependency, self-contained single-file HTML report with interactive topology',
        command: 'export:report',
        category: 'utility',
        priority: 100,
      },
    ];
  }, []);

  // Filter actions based on query
  const filteredActions = useMemo(() => {
    const allActions = [...builtInActions, ...actions];
    if (!query.trim()) return allActions.slice(0, 6);
    const q = query.toLowerCase();
    return allActions.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.command.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
    );
  }, [builtInActions, actions, query]);

  // Combined selectable items
  type UnifiedItem =
    | { type: 'action'; item: ActionItem }
    | { type: 'doc'; item: SearchItem };

  const unifiedList = useMemo<UnifiedItem[]>(() => {
    const list: UnifiedItem[] = [];
    for (const a of filteredActions) {
      list.push({ type: 'action', item: a });
    }
    for (const d of documentResults) {
      list.push({ type: 'doc', item: d });
    }
    return list;
  }, [filteredActions, documentResults]);

  // Reset selected item on query change or open
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, isOpen]);

  // Auto-focus input on open and lock body scroll
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setToastMsg(null);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);

      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      return () => {
        clearTimeout(timer);
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector('[data-active="true"]') as HTMLElement | null;
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  const handleCopyAction = async (action: ActionItem) => {
    try {
      await navigator.clipboard.writeText(action.command);
      playTelemetrySound('victory');
      setToastMsg(`Copied "${action.command}" to clipboard!`);
      setTimeout(() => setToastMsg(null), 2500);
    } catch {
      // Fallback
    }
  };

  const handleSelect = (unified: UnifiedItem, shiftKey: boolean = false) => {
    if (unified.type === 'action') {
      if (unified.item.id === 'export-standalone-report') {
        playTelemetrySound('click');
        onClose();
        setIsExportModalOpen(true);
        return;
      }
      if (shiftKey || (unified.item.availableFlags && unified.item.availableFlags.length > 0)) {
        playTelemetrySound('click');
        setSelectedActionForPreview(unified.item);
      } else {
        handleCopyAction(unified.item);
      }
    } else {
      const item = unified.item;
      playTelemetrySound('nav');
      if (item.phaseId) {
        selectPhase(item.phaseId);
      }
      if (item.path) {
        openDocument(item.path);
      }
      onClose();
    }
  };

  // Keyboard navigation inside palette
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (unifiedList.length > 0 ? (prev + 1) % unifiedList.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (unifiedList.length > 0 ? (prev - 1 + unifiedList.length) % unifiedList.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (unifiedList[selectedIndex]) {
        handleSelect(unifiedList[selectedIndex], e.shiftKey);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[70] flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command Palette and Search"
          className="relative w-full max-w-2xl flex flex-col max-h-[75vh] shadow-2xl shadow-black/80"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={handleKeyDown}
        >
          {/* Decoupled Background Visual Shell (avoids clipping dropdowns and keyboard tooltips) */}
          <div className="absolute inset-0 pointer-events-none z-0">
            <ChamferCard
              cutSize={10}
              corner="bottom-right"
              className="w-full h-full border-slate-700/80 bg-slate-900 shadow-2xl"
            />
          </div>

          {/* Foreground Interactive Content */}
          <div className="relative z-10 flex flex-col flex-1 overflow-hidden">
            {/* Search Input Bar */}
            <div className="flex items-center px-4 py-3.5 border-b border-slate-800 bg-slate-900/90 gap-3">
            <Search className="h-5 w-5 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type an action command or search phases, plans, tasks..."
              className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
            />
            {query ? (
              <button
                onClick={() => setQuery('')}
                className="text-slate-500 hover:text-slate-300 p-1 rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-800 rounded border border-slate-700">
                ESC
              </kbd>
            )}
          </div>

          {/* Toast Notification */}
          {toastMsg && (
            <div className="px-4 py-2 bg-emerald-500/20 border-b border-emerald-500/30 text-emerald-400 text-xs font-mono flex items-center justify-between animate-fade-in">
              <span>{toastMsg}</span>
              <span className="text-[10px] opacity-75">Ready to paste into your agent harness!</span>
            </div>
          )}

          {/* Results List */}
          <div ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-1">
            {unifiedList.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                No matching actions or items found for <span className="text-slate-300 font-medium">"{query}"</span>
              </div>
            ) : (
              unifiedList.map((entry, idx) => {
                const isSelected = idx === selectedIndex;

                if (entry.type === 'action') {
                  const action = entry.item;
                  return (
                    <div
                      key={`action-${action.id}`}
                      data-active={isSelected}
                      onClick={(e) => handleSelect(entry, e.shiftKey)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-slate-800 text-white border border-amber-500/40 shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className="h-7 w-7 rounded-md flex items-center justify-center shrink-0 border text-amber-400 bg-amber-950/40 border-amber-800/50">
                          {action.isRecommended ? (
                            <Zap className="h-3.5 w-3.5 text-amber-400" />
                          ) : (
                            <Terminal className="h-3.5 w-3.5 text-amber-300" />
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate text-slate-100">
                              {action.title}
                            </span>
                            {action.isRecommended && (
                              <span className="px-1.5 py-0.2 rounded-full text-[9px] uppercase font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                Recommended
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-400 truncate font-mono">
                            {action.command}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0 ml-3">
                        {action.availableFlags && action.availableFlags.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedActionForPreview(action);
                            }}
                            className="p-1 rounded bg-slate-750 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700"
                            title="Configure parameters and flags"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full uppercase bg-slate-800 text-amber-400/90 border border-amber-800/40">
                          Copy Command
                        </span>
                        {isSelected && <CornerDownLeft className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                      </div>
                    </div>
                  );
                }

                // Document / Search item
                const item = entry.item;
                const Icon = CATEGORY_ICONS[item.category] || FileText;
                const badgeStyle = CATEGORY_COLORS[item.category] || 'text-slate-400 bg-slate-800 border-slate-700';

                return (
                  <div
                    key={`doc-${item.id}`}
                    data-active={isSelected}
                    onClick={() => handleSelect(entry)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-slate-800 text-white border border-cyan-500/30'
                        : 'text-slate-300 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 border ${badgeStyle}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-medium truncate">{item.title}</span>
                        {item.subtitle && (
                          <span className="text-xs text-slate-400 truncate">{item.subtitle}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0 ml-3">
                      {item.badge && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full uppercase bg-slate-800/80 text-slate-300 border border-slate-700/60">
                          {item.badge}
                        </span>
                      )}
                      {isSelected && <CornerDownLeft className="h-3.5 w-3.5 text-cyan-400 shrink-0" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer info bar */}
          <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-3">
              <span>
                <kbd className="px-1 py-0.5 bg-slate-800 rounded border border-slate-700 mr-1 font-mono">↑</kbd>
                <kbd className="px-1 py-0.5 bg-slate-800 rounded border border-slate-700 mr-1 font-mono">↓</kbd>
                Navigate
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 mr-1 font-mono">↵</kbd>
                Execute / Copy
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 mr-1 font-mono">Shift+↵</kbd>
                Parameters
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 mr-1 font-mono">ESC</kbd>
                Close
              </span>
            </div>
            <div>
              {unifiedList.length} {unifiedList.length === 1 ? 'item' : 'items'}
            </div>
          </div>
          </div>
        </div>
      </div>

      {/* Payload Preview Modal */}
      <PayloadPreviewModal
        isOpen={Boolean(selectedActionForPreview)}
        onClose={() => setSelectedActionForPreview(null)}
        action={selectedActionForPreview}
        onCopied={(cmd) => {
          setToastMsg(`Copied "${cmd}" to clipboard!`);
          setTimeout(() => setToastMsg(null), 2500);
          setSelectedActionForPreview(null);
        }}
      />
    </>
  );
};
