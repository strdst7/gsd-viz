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

  return (
    <header
      className={`w-full bg-white border-b-2 border-black sticky top-0 z-40 select-none ${className}`}
      role="banner"
    >
      <div className="max-w-[1720px] mx-auto px-4 md:px-8 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        {/* Brand & Screen Breadcrumbs */}
        <div className="flex items-center space-x-4">
          {/* Wipeout AG-Systems / 2048 style icon & protocol badge */}
          <div className="flex items-center space-x-2">
            <div
              className="w-8 h-8 bg-black text-white flex items-center justify-center font-bold tracking-tighter text-xs"
              style={{
                clipPath:
                  'polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%)',
              }}
              title="A·G·R·C PROTOCOL"
            >
              <BrandIcon variant="mark" size={24} className="text-white" />
            </div>
            <div className="leading-none">
              <span className="block text-[10px] tracking-widest uppercase font-mono-tech text-gray-500 font-bold">
                A·G·R·C PROTOCOL <span className="text-gray-400 font-normal">://gsd_viz</span>
              </span>
              <span className="font-condensed font-black text-xl tracking-wider text-black">
                {projectName}
              </span>
            </div>
          </div>

          <div className="h-6 w-[2px] bg-gray-300 hidden sm:block" />

          {/* Wipeout Screen Title Signature */}
          <div className="flex flex-col">
            <div className="flex items-center space-x-1.5 text-[9px] font-bold tracking-wider uppercase text-gray-700">
              <span className="w-2 h-2 bg-black inline-block" />
              <span>SYSTEM CONSOLE • RELEASE v1.1</span>
            </div>
            <div className="flex items-center space-x-1 mt-0.5">
              {/* Wipeout curved pill glyph */}
              <span className="inline-block w-3.5 h-6 bg-black rounded-r-full mr-1.5" />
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
            className="flex items-center space-x-1.5 bg-neutral-100 hover:bg-neutral-200 border border-neutral-400 px-2.5 py-1 rounded text-black transition-colors"
            title="Scan Workspace Repositories"
            aria-label="Scan Sectors"
          >
            <Radar className="w-3.5 h-3.5 text-[#ff001e]" />
            <span className="font-bold text-[10px] uppercase tracking-wider text-neutral-700 hidden sm:inline">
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
              className="hidden md:flex items-center space-x-2 bg-gray-100 hover:bg-gray-200 border border-gray-400 px-2.5 py-1 rounded text-black transition-colors"
              title="Quick Search [/]"
            >
              <span className="font-bold text-[10px] uppercase tracking-wider text-gray-600">SEARCH</span>
              <kbd className="bg-black text-white text-[10px] px-1.5 py-0.2 rounded font-mono-tech">
                /
              </kbd>
            </button>
          )}

          {/* Node Latency Indicator */}
          <div
            className="hidden lg:flex items-center space-x-2 bg-gray-100 px-3 py-1 rounded border border-gray-300"
            title={`SSE status: ${connectionState}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-[#ff001e] animate-ping' : 'bg-gray-400'
              }`}
            />
            <span className="text-gray-500 font-bold">NODE LATENCY:</span>
            <span className="font-bold text-black font-condensed text-sm">
              {isConnected ? '12.4 ms' : 'DISCONNECTED'}
            </span>
          </div>

          {/* Cluster Theme Badge */}
          <div className="flex items-center space-x-2 bg-black text-white px-3 py-1 rounded">
            <span className="text-[10px] text-gray-400 font-mono-tech">CLUSTER:</span>
            <span className="text-xs font-bold tracking-wider text-[#ff001e] font-mono-tech">
              WIPEOUT // AG-RACING
            </span>
          </div>

          {/* SFX Sound Toggle */}
          <button
            type="button"
            onClick={handleToggleSound}
            className={`p-1.5 border border-black rounded transition-colors ${
              soundOn ? 'bg-black text-white' : 'bg-white text-black hover:bg-gray-100'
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
              className="p-1.5 border border-black rounded hover:bg-black hover:text-white transition-colors relative"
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
