import React, { useState } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { WipeoutCutBox } from '../wipeout/WipeoutCutBox.tsx';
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

  const displayedProjects = lastScannedProjects ?? (discoveredProjects.length > 0 ? discoveredProjects : []);

  const isCurrentActive = (projectPath: string) => {
    if (!activeProjectRoot) return false;
    return (
      activeProjectRoot.replace(/\\/g, '/').toLowerCase().replace(/\/+$/, '') ===
      projectPath.replace(/\\/g, '/').toLowerCase().replace(/\/+$/, '')
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      {/* Wipeout Cut Corner Modal Container */}
      <WipeoutCutBox
        variant="default"
        cutCorner="bottom-right"
        cutSize={18}
        className="w-full max-w-3xl bg-[#0b0c10] border-2 border-white/20 text-white shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header HUD Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#14161d] border-b border-white/10 select-none">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-[#ff001e] text-white">
              <Radar className={`w-5 h-5 ${isScanning ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-mono tracking-widest text-[#ff001e] font-bold">
                  SYS//RECON_V2
                </span>
                <span className="text-[10px] font-mono tracking-widest text-white/40">|</span>
                <span className="text-[10px] font-mono tracking-widest text-[#00f0ff]">
                  SECTOR DISCOVERY
                </span>
              </div>
              <h2
                id="scanner-modal-title"
                className="text-lg font-black tracking-wider uppercase font-mono text-white"
              >
                SECTOR SCANNER // WORKSPACE RECON
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          {errorMessage && (
            <div className="p-3 bg-[#ff001e]/10 border-l-4 border-[#ff001e] flex items-center space-x-3 text-sm text-[#ff6677]">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="font-mono">{errorMessage}</span>
            </div>
          )}

          {/* Scan Controls Form */}
          <form onSubmit={handleScan} className="space-y-4">
            <div>
              <label
                htmlFor="workspace-root-input"
                className="block text-xs font-mono font-bold tracking-widest uppercase text-white/70 mb-2 flex items-center justify-between"
              >
                <span className="flex items-center space-x-2">
                  <FolderSearch className="w-3.5 h-3.5 text-[#00f0ff]" />
                  <span>WORKSPACE ROOT SECTOR PATH</span>
                </span>
                <span className="text-[10px] text-white/40 font-normal">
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
                  className="w-full bg-[#181a20] border border-white/20 px-4 py-2.5 text-sm font-mono text-white placeholder-white/30 focus:outline-none focus:border-[#00f0ff] focus:ring-1 focus:ring-[#00f0ff] transition-all"
                />
              </div>
            </div>

            {/* Quick-Select Recent Roots */}
            {recentWorkspaceRoots.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono tracking-wider text-white/50 flex items-center space-x-1.5 uppercase">
                  <History className="w-3 h-3 text-[#ff001e]" />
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
                      className={`text-xs font-mono px-2.5 py-1 transition-all truncate max-w-xs border ${
                        scanPath === root
                          ? 'bg-[#00f0ff]/20 text-[#00f0ff] border-[#00f0ff]'
                          : 'bg-[#181a20] text-white/80 border-white/10 hover:border-white/30 hover:text-white'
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
              <div className="bg-[#14161d] p-3 border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-white/70 flex items-center space-x-1.5 uppercase">
                    <Sliders className="w-3.5 h-3.5 text-[#00f0ff]" />
                    <span>SCAN DEPTH</span>
                  </span>
                  <span className="text-white font-bold px-2 py-0.5 bg-[#00f0ff]/20 text-[#00f0ff]">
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
                  className="w-full accent-[#00f0ff] cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-mono text-white/40">
                  <span>1 (SHALLOW)</span>
                  <span>3 (STANDARD)</span>
                  <span>5 (DEEP)</span>
                </div>
              </div>

              <div>
                <WipeoutCutBox
                  as="button"
                  type="submit"
                  variant={isScanning ? 'default' : 'red'}
                  cutCorner="bottom-right"
                  cutSize={12}
                  disabled={isScanning}
                  className="w-full py-3.5 px-4 flex items-center justify-center space-x-2 font-mono font-bold tracking-widest text-sm uppercase transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isScanning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#00f0ff]" />
                      <span>PROBING SECTOR...</span>
                    </>
                  ) : (
                    <>
                      <Radar className="w-4 h-4" />
                      <span>INITIATE SECTOR SCAN</span>
                    </>
                  )}
                </WipeoutCutBox>
              </div>
            </div>
          </form>

          {/* Discovered Repositories Section */}
          <div className="border-t border-white/10 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-mono tracking-wider uppercase text-white/70">
                <FolderGit2 className="w-4 h-4 text-[#00f0ff]" />
                <span>DISCOVERED GSD REPOSITORIES ({displayedProjects.length})</span>
              </div>
              {displayedProjects.length > 0 && (
                <span className="text-[10px] font-mono text-white/40">
                  READY FOR HOT SWITCH
                </span>
              )}
            </div>

            {displayedProjects.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-white/10 bg-[#14161d]/50 space-y-2">
                <Radar className="w-8 h-8 text-white/30 mx-auto" />
                <p className="text-xs font-mono text-white/50 tracking-wider">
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
                      className={`p-3 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors ${
                        active
                          ? 'bg-[#00f0ff]/10 border-[#00f0ff]/50'
                          : 'bg-[#14161d] border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                          <span className="font-mono font-bold text-sm text-white tracking-wide truncate">
                            {project.name}
                          </span>
                          <span className="px-1.5 py-0.2 text-[10px] font-mono bg-white/10 text-white/80 border border-white/10">
                            {project.milestone || 'v1.0'}
                          </span>
                          {active && (
                            <span className="px-1.5 py-0.2 text-[10px] font-mono bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/30 font-bold flex items-center space-x-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>ACTIVE SECTOR</span>
                            </span>
                          )}
                        </div>

                        <div
                          className="text-xs font-mono text-white/40 truncate"
                          title={project.path}
                        >
                          {project.path}
                        </div>

                        {project.progress && (
                          <div className="flex items-center space-x-3 text-[10px] font-mono text-white/60">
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
                          <div className="text-xs font-mono text-[#00f0ff] px-3 py-1.5 border border-[#00f0ff]/30 bg-[#00f0ff]/10 text-center tracking-wider uppercase">
                            CURRENT CONTEXT
                          </div>
                        ) : (
                          <WipeoutCutBox
                            as="button"
                            variant="hud-blue"
                            cutCorner="bottom-right"
                            cutSize={8}
                            disabled={isSwitching}
                            onClick={() => handleSwitchProject(project.path)}
                            className="w-full sm:w-auto px-4 py-2 font-mono text-xs font-bold tracking-wider uppercase flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {isSwitching ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin text-white" />
                                <span>SWITCHING...</span>
                              </>
                            ) : (
                              <>
                                <span>SWITCH TO PROJECT</span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#00f0ff]" />
                              </>
                            )}
                          </WipeoutCutBox>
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
        <div className="px-6 py-2.5 bg-[#14161d] border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-white/40 select-none">
          <span>GSD FLEET CONTROLLER // PROTOCOL 14</span>
          <span>PERSISTENCE: LOCALSTORAGE [HUB-05]</span>
        </div>
      </WipeoutCutBox>
    </div>
  );
};
