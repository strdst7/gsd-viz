import React from 'react';
import { useProjectStore } from '../../../store/project-store.ts';
import { BrandIcon } from '../../brand/BrandIcon.tsx';
import { AlertsCenter } from '../../alerts/AlertsCenter.tsx';
import {
  toggleSound,
  isSoundEnabled,
  playTelemetrySound,
} from '../telemetry-sound.ts';
import { Volume2, VolumeX, Bell, Radar } from 'lucide-react';
import { ThemeSelector } from '../../theme/ThemeSelector.tsx';

export interface WipeoutTopBarProps {
  onOpenPalette?: () => void;
  activeViewTitle?: string;
  className?: string;
}

export const WipeoutTopBar: React.FC<WipeoutTopBarProps> = ({
  onOpenPalette,
  activeViewTitle = 'GLOBAL FLEET TELEMETRY',
  className = '',
}) => {
  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const connectionState = useProjectStore((s) => s.connectionState);
  const activeAlerts = useProjectStore((s) => s.activeAlerts);
  const setIsScanModalOpen = useProjectStore((s) => s.setIsScanModalOpen);
  const [isAlertsOpen, setIsAlertsOpen] = React.useState(false);
  const [soundOn, setSoundOn] = React.useState(() => isSoundEnabled());

  const projectName = projectSnapshot?.projectName || 'NEXUS//ENTERPRISE';

  const handleToggleSound = () => {
    const next = toggleSound();
    setSoundOn(next);
    if (next) {
      playTelemetrySound('nav');
    }
  };

  const isConnected = connectionState === 'connected';

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isDark = activeTheme === 'wipeout_dark';
  const selectedMilestoneId = useProjectStore((s) => s.selectedMilestoneId);
  const milestones = projectSnapshot?.milestones || [];
  const activeMilestone =
    milestones.find((m) => m.id === selectedMilestoneId) ||
    milestones.find((m) => m.status === 'in-progress') ||
    milestones[milestones.length - 1] ||
    milestones[0];
  const activeMilestoneVersion = activeMilestone?.version || activeMilestone?.id || 'LATEST';

  return (
    <header
      className={`w-full border-b-2 sticky top-0 z-40 select-none transition-colors ${
        isDark ? 'bg-[#12141a] border-white text-white' : 'bg-white border-black text-black'
      } ${className}`}
      role="banner"
    >
      <div className="max-w-[1720px] mx-auto px-4 md:px-8 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        {/* Brand & Screen Breadcrumbs */}
        <div className="flex items-center space-x-4">
          {/* Brand Icon & Real Project Info */}
          <div className="flex items-center space-x-2">
            <div
              className={`w-8 h-8 flex items-center justify-center font-bold tracking-tighter text-xs ${
                isDark ? 'bg-white text-black' : 'bg-black text-white'
              }`}
              style={{
                clipPath:
                  'polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%)',
              }}
              title={projectName}
            >
              <BrandIcon variant="mark" size={24} className={isDark ? 'text-black' : 'text-white'} />
            </div>
            <div className="leading-none">
              <span className={`block text-[10px] tracking-widest uppercase font-mono-tech font-bold ${
                isDark ? 'text-neutral-300' : 'text-neutral-800'
              }`}>
                ://GSD-VIZ
              </span>
              <span className={`font-condensed font-black text-xl tracking-wider ${
                isDark ? 'text-white' : 'text-black'
              }`}>
                {projectName}
              </span>
            </div>
          </div>

          <div className={`h-6 w-[2px] hidden sm:block ${isDark ? 'bg-neutral-700' : 'bg-gray-300'}`} />

          {/* Wipeout Screen Title Signature */}
          <div className="flex flex-col">
            <div className={`flex items-center space-x-1.5 text-[9px] font-bold tracking-wider uppercase ${
              isDark ? 'text-neutral-400' : 'text-gray-700'
            }`}>
              <span className={`w-2 h-2 inline-block ${isDark ? 'bg-white' : 'bg-black'}`} />
              <span>SYSTEM CONSOLE • RELEASE {activeMilestoneVersion}</span>
            </div>
            <div className="flex items-center space-x-1 mt-0.5">
              {/* Wipeout curved pill glyph */}
              <span className={`inline-block w-3.5 h-6 rounded-r-full mr-1.5 ${isDark ? 'bg-white' : 'bg-black'}`} />
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight uppercase leading-none font-condensed">
                {activeViewTitle}
              </h1>
            </div>
          </div>
        </div>

        {/* Right Telemetry Cluster & Controls */}
        <div className="flex items-center space-x-3 self-end sm:self-center font-mono-tech text-xs">
          {/* Sector Scanner Modal Trigger */}
          <button
            type="button"
            onClick={() => {
              playTelemetrySound('nav');
              setIsScanModalOpen(true);
            }}
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded transition-colors ${
              isDark
                ? 'bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-white'
                : 'bg-neutral-100 hover:bg-neutral-200 border border-neutral-400 text-black'
            }`}
            title="Scan Workspace Repositories"
            aria-label="Scan Sectors"
          >
            <Radar className="w-3.5 h-3.5 text-[#ff001e]" />
            <span className={`font-bold text-[10px] uppercase tracking-wider hidden sm:inline ${
              isDark ? 'text-neutral-300' : 'text-neutral-700'
            }`}>
              SCAN SECTORS
            </span>
          </button>

          {/* Quick Search Trigger */}
          {onOpenPalette && (
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                onOpenPalette();
              }}
              className={`hidden md:flex items-center space-x-2 px-2.5 py-1 rounded transition-colors ${
                isDark
                  ? 'bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-white'
                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-400 text-black'
              }`}
              title="Quick Search [/]"
            >
              <span className={`font-bold text-[10px] uppercase tracking-wider ${
                isDark ? 'text-neutral-300' : 'text-gray-600'
              }`}>SEARCH</span>
              <kbd className={`text-[10px] px-1.5 py-0.2 rounded font-mono-tech ${
                isDark ? 'bg-white text-black font-bold' : 'bg-black text-white'
              }`}>
                /
              </kbd>
            </button>
          )}

          {/* Node Latency Indicator */}
          <div
            className={`hidden lg:flex items-center space-x-2 px-3 py-1 rounded border ${
              isDark
                ? 'bg-neutral-800 border-neutral-700 text-white'
                : 'bg-gray-100 border-gray-300 text-black'
            }`}
            title={`SSE status: ${connectionState}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-[#ff001e] animate-ping' : 'bg-gray-400'
              }`}
            />
            <span className={`font-bold ${isDark ? 'text-neutral-300' : 'text-neutral-800'}`}>NODE LATENCY:</span>
            <span className={`font-bold font-condensed text-sm ${isDark ? 'text-white' : 'text-black'}`}>
              {isConnected ? '12.4 ms' : 'DISCONNECTED'}
            </span>
          </div>

          {/* Cluster Theme Selector Dropdown */}
          <ThemeSelector variant="wipeout" />

          {/* SFX Sound Toggle */}
          <button
            type="button"
            onClick={handleToggleSound}
            className={`p-1.5 border rounded transition-colors ${
              isDark
                ? soundOn ? 'bg-white text-black border-white' : 'bg-neutral-900 text-white border-neutral-700 hover:bg-neutral-800'
                : soundOn ? 'bg-black text-white border-black' : 'bg-white text-black border-black hover:bg-gray-100'
            }`}
            title={soundOn ? 'Mute UI SFX [M]' : 'Enable UI SFX [M]'}
            aria-label="Toggle UI Audio"
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 text-gray-400" />
            )}
          </button>

          {/* Alerts Center Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                setIsAlertsOpen((prev) => !prev);
              }}
              className={`p-1.5 border rounded transition-colors relative ${
                isDark
                  ? 'border-neutral-600 hover:border-white hover:bg-neutral-800 text-white'
                  : 'border-black hover:bg-black hover:text-white text-black'
              }`}
              title="Alerts Center"
              aria-label="Open Alerts"
            >
              <Bell className="w-4 h-4" />
              {activeAlerts.length > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#ff001e] ring-2 ring-white" />
              )}
            </button>
            <AlertsCenter
              isOpen={isAlertsOpen}
              onClose={() => setIsAlertsOpen(false)}
            />
          </div>
        </div>
      </div>
    </header>
  );
};
