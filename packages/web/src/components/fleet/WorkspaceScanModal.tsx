import React, { useState } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import {
  FolderSearch,
  Radar,
  X,
  History,
  Sliders,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  FolderGit2,
  Loader2,
} from 'lucide-react';
import type { DiscoveredProject } from '@gsd-viz/shared';

export interface WorkspaceScanModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const WorkspaceScanModal: React.FC<WorkspaceScanModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const storeIsOpen = useProjectStore((s) => s.isScanModalOpen);
  const setIsScanModalOpen = useProjectStore((s) => s.setIsScanModalOpen);
  const isScanning = useProjectStore((s) => s.isScanning);
  const isSwitching = useProjectStore((s) => s.isSwitching);
  const scanWorkspace = useProjectStore((s) => s.scanWorkspace);
  const switchActiveProject = useProjectStore((s) => s.switchActiveProject);
  const recentWorkspaceRoots = useProjectStore((s) => s.recentWorkspaceRoots);
  const activeProjectRoot = useProjectStore((s) => s.activeProjectRoot);
  const discoveredProjects = useProjectStore((s) => s.discoveredProjects);

  const isModalOpen = typeof propIsOpen === 'boolean' ? propIsOpen : storeIsOpen;

  const [scanPath, setScanPath] = useState('');
  const [scanDepth, setScanDepth] = useState<number>(2);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastScannedProjects, setLastScannedProjects] = useState<DiscoveredProject[] | null>(null);

  if (!isModalOpen) return null;

  const handleClose = () => {
    setErrorMessage(null);
    if (propOnClose) {
      propOnClose();
    } else {
      setIsScanModalOpen(false);
    }
  };

  const handleScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);

    const targetRoot = scanPath.trim();
    const result = await scanWorkspace(targetRoot || undefined, scanDepth);
    if (!result) {
      setErrorMessage('Scan failed. Ensure the directory path exists and is accessible.');
      setLastScannedProjects(null);
    } else {
      setLastScannedProjects(result.projects || []);
    }
  };

  const handleSelectRecentRoot = (root: string) => {
    setScanPath(root);
    setErrorMessage(null);
  };

  const handleSwitchProject = async (projectPath: string) => {
    setErrorMessage(null);
    const success = await switchActiveProject(projectPath);
    if (success) {
      handleClose();
    } else {
      setErrorMessage(`Failed to switch active project to ${projectPath}`);
    }
  };

  // Normalized path comparison helper
  const isCurrentActive = (projectPath: string) => {
    if (!projectPath || !activeProjectRoot) return false;
    const normA = projectPath.replace(/\\/g, '/').toLowerCase().replace(/\/+$/, '');
    const normB = activeProjectRoot.replace(/\\/g, '/').toLowerCase().replace(/\/+$/, '');
    return normA === normB;
  };

  // Projects to display in the modal list
  const displayedProjects = lastScannedProjects || discoveredProjects;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="w-full max-w-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden rounded-[var(--theme-corner-radius,0.5rem)]">
        {/* Header HUD Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] select-none">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-[var(--accent-primary)] text-[var(--bg-canvas)] rounded">
              <Radar className={`w-5 h-5 ${isScanning ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-mono tracking-widest text-[var(--accent-primary)] font-bold">
                  SYS//RECON_V2
                </span>
                <span className="text-[10px] font-mono tracking-widest text-[var(--text-muted)]">|</span>
                <span className="text-[10px] font-mono tracking-widest text-[var(--text-muted)]">
                  SECTOR DISCOVERY
                </span>
              </div>
              <h2
                id="scanner-modal-title"
                className="text-lg font-black tracking-wider uppercase font-mono text-[var(--text-primary)]"
              >
                SECTOR SCANNER // WORKSPACE RECON
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition-colors rounded"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          {errorMessage && (
            <div className="p-3 bg-rose-950/40 border-l-4 border-rose-500 flex items-center space-x-3 text-sm text-rose-300 rounded">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="font-mono">{errorMessage}</span>
            </div>
          )}

          {/* Scan Controls Form */}
          <form onSubmit={handleScan} className="space-y-4">
            <div>
              <label
                htmlFor="workspace-root-input"
                className="block text-xs font-mono font-bold tracking-widest uppercase text-[var(--text-muted)] mb-2 flex items-center justify-between"
              >
                <span className="flex items-center space-x-2">
                  <FolderSearch className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>WORKSPACE ROOT SECTOR PATH</span>
                </span>
                <span className="text-[10px] text-[var(--text-muted)] font-normal">
                  LEAVE EMPTY FOR DEFAULT DISCOVERY ROOT
                </span>
              </label>

              <div className="relative">
                <input
                  id="workspace-root-input"
                  type="text"
                  value={scanPath}
                  onChange={(e) => setScanPath(e.target.value)}
                  placeholder="e.g. C:\Users\... or /Users/name/projects (optional)"
                  disabled={isScanning}
                  className="w-full bg-[var(--bg-muted)] border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] transition-all rounded"
                />
              </div>
            </div>

            {/* Quick-Select Recent Roots */}
            {recentWorkspaceRoots.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono tracking-wider text-[var(--text-muted)] flex items-center space-x-1.5 uppercase">
                  <History className="w-3 h-3 text-[var(--accent-primary)]" />
                  <span>RECENT TARGET SECTORS:</span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {recentWorkspaceRoots.map((root) => (
                    <button
                      key={root}
                      type="button"
                      onClick={() => handleSelectRecentRoot(root)}
                      disabled={isScanning}
                      title={root}
                      className={`text-xs font-mono px-2.5 py-1 transition-all truncate max-w-xs border rounded ${
                        scanPath === root
                          ? 'bg-[var(--accent-glow)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-muted)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {root}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Scan Depth Slider & Action Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end pt-2">
              <div className="bg-[var(--bg-muted)] p-3 border border-[var(--border-subtle)] space-y-2 rounded">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--text-muted)] flex items-center space-x-1.5 uppercase">
                    <Sliders className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>SCAN DEPTH</span>
                  </span>
                  <span className="font-bold px-2 py-0.5 bg-[var(--accent-glow)] text-[var(--accent-primary)] rounded">
                    LEVEL {scanDepth}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={scanDepth}
                  onChange={(e) => setScanDepth(Number(e.target.value))}
                  disabled={isScanning}
                  className="w-full accent-[var(--accent-primary)] cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-mono text-[var(--text-muted)]">
                  <span>1 (SHALLOW)</span>
                  <span>3 (STANDARD)</span>
                  <span>5 (DEEP)</span>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isScanning}
                  className="w-full py-3.5 px-4 flex items-center justify-center space-x-2 font-mono font-bold tracking-widest text-sm uppercase transition-all rounded bg-[var(--accent-primary)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {isScanning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>PROBING SECTOR...</span>
                    </>
                  ) : (
                    <>
                      <Radar className="w-4 h-4" />
                      <span>INITIATE SECTOR SCAN</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Discovered Repositories Section */}
          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-mono tracking-wider uppercase text-[var(--text-muted)]">
                <FolderGit2 className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>DISCOVERED GSD REPOSITORIES ({displayedProjects.length})</span>
              </div>
              {displayedProjects.length > 0 && (
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  READY FOR HOT SWITCH
                </span>
              )}
            </div>

            {displayedProjects.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[var(--border-subtle)] bg-[var(--bg-muted)]/50 space-y-2 rounded">
                <Radar className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
                <p className="text-xs font-mono text-[var(--text-muted)] tracking-wider">
                  NO SECTORS DISCOVERED YET. ENTER A PATH OR CLICK SCAN TO PROBE.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                {displayedProjects.map((project) => {
                  const active = isCurrentActive(project.path);
                  return (
                    <div
                      key={project.id || project.path}
                      className={`p-3 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors rounded ${
                        active
                          ? 'bg-[var(--accent-glow)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] hover:border-[var(--text-muted)]'
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                          <span className="font-mono font-bold text-sm text-[var(--text-primary)] tracking-wide truncate">
                            {project.name}
                          </span>
                          <span className="px-1.5 py-0.2 text-[10px] font-mono bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border-subtle)] rounded">
                            {project.milestone || 'v1.0'}
                          </span>
                          {active && (
                            <span className="px-1.5 py-0.2 text-[10px] font-mono bg-[var(--accent-primary)] text-[var(--bg-canvas)] font-bold flex items-center space-x-1 rounded">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>ACTIVE SECTOR</span>
                            </span>
                          )}
                        </div>

                        <div
                          className="text-xs font-mono text-[var(--text-muted)] truncate"
                          title={project.path}
                        >
                          {project.path}
                        </div>

                        {project.progress && (
                          <div className="flex items-center space-x-3 text-[10px] font-mono text-[var(--text-muted)]">
                            <span>PROGRESS: {Math.round(project.progress.percent || 0)}%</span>
                            <span>•</span>
                            <span>
                              PHASES: {project.progress.completedPhases || 0}/
                              {project.progress.phases || 0}
                            </span>
                            <span>•</span>
                            <span>
                              PLANS: {project.progress.completedPlans || 0}/
                              {project.progress.plans || 0}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex-shrink-0 w-full sm:w-auto">
                        {active ? (
                          <div className="text-xs font-mono text-[var(--accent-primary)] px-3 py-1.5 border border-[var(--accent-primary)] bg-[var(--accent-glow)] text-center tracking-wider uppercase rounded font-bold">
                            CURRENT CONTEXT
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isSwitching}
                            onClick={() => handleSwitchProject(project.path)}
                            className="w-full sm:w-auto px-4 py-2 font-mono text-xs font-bold tracking-wider uppercase flex items-center justify-center space-x-1.5 cursor-pointer rounded bg-[var(--accent-primary)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50 transition-opacity"
                          >
                            {isSwitching ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>SWITCHING...</span>
                              </>
                            ) : (
                              <>
                                <span>SWITCH TO PROJECT</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer HUD info */}
        <div className="px-6 py-2.5 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] select-none">
          <span>GSD FLEET CONTROLLER // PROTOCOL 14</span>
          <span>PERSISTENCE: LOCALSTORAGE [HUB-05]</span>
        </div>
      </div>
    </div>
  );
};
