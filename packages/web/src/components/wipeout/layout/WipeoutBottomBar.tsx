import React from 'react';
import { useProjectStore } from '../../../store/project-store.ts';
import { playTelemetrySound } from '../telemetry-sound.ts';

export interface WipeoutBottomBarProps {
  packetCount?: number | string;
  latencyMs?: number | string;
  onRecenter?: () => void;
  onSearch?: () => void;
  onToggleHud?: () => void;
  className?: string;
}

export const WipeoutBottomBar: React.FC<WipeoutBottomBarProps> = ({
  packetCount = '1,477,729',
  latencyMs = '12.4 ms',
  onRecenter,
  onSearch,
  onToggleHud,
  className = '',
}) => {
  const connectionState = useProjectStore((s) => s.connectionState);

  const isConnected = connectionState === 'connected';

  const handleRecenter = () => {
    playTelemetrySound('click');
    if (onRecenter) onRecenter();
  };

  const handleSearch = () => {
    playTelemetrySound('click');
    if (onSearch) onSearch();
  };

  const handleToggleHud = () => {
    playTelemetrySound('click');
    if (onToggleHud) onToggleHud();
  };

  return (
    <footer
      className={`w-full bg-white border-t-2 border-black py-2 px-4 md:px-8 text-black z-30 font-mono-tech text-xs select-none ${className}`}
      role="contentinfo"
      aria-label="Controller Hotkey and Telemetry Strip"
    >
      <div className="max-w-[1720px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3 font-condensed font-bold text-sm">
        {/* Left Telemetry Cluster */}
        <div className="flex items-center space-x-3 text-xs font-mono-tech text-gray-700">
          <div className="flex items-center space-x-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'
              }`}
            />
            <span className="font-bold text-black uppercase">
              {isConnected ? 'SSE STREAM: CONNECTED' : `SSE: ${connectionState.toUpperCase()}`}
            </span>
          </div>
          <span className="text-gray-300">|</span>
          <div className="flex items-center space-x-1">
            <span className="text-black font-bold">{packetCount}</span>
            <span className="text-gray-500 hidden sm:inline">EVENTS</span>
          </div>
          <span className="text-gray-300">|</span>
          <div className="flex items-center space-x-1">
            <span className="text-gray-500">LAT:</span>
            <span className="text-black font-bold font-mono-tech">{latencyMs}</span>
          </div>
        </div>

        {/* Center Controller Legend */}
        <div className="flex items-center space-x-4 md:space-x-6 flex-wrap justify-center text-xs">
          {/* Wipeout 4-dot Navigation Glyph */}
          <div className="flex items-center space-x-1">
            <div className="flex space-x-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-black inline-block" />
              <span className="w-1.5 h-1.5 rounded-full bg-black inline-block" />
              <span className="w-1.5 h-1.5 rounded-full bg-black inline-block" />
              <span className="w-1.5 h-1.5 rounded-full bg-black inline-block" />
            </div>
            <span className="tracking-widest uppercase ml-1 font-mono-tech text-[10px] text-gray-600">
              HUD
            </span>
          </div>

          {/* Quick Action Hotkeys */}
          <button
            type="button"
            onClick={handleRecenter}
            className="flex items-center space-x-1 hover:text-[#ff001e] transition-colors cursor-pointer"
            title="Recenter Camera View"
          >
            <kbd className="bg-black text-white px-1.5 py-0.2 rounded font-mono-tech text-[10px] font-bold">
              ESC
            </kbd>
            <span className="tracking-wider uppercase">RECENTER</span>
          </button>

          <button
            type="button"
            onClick={handleSearch}
            className="flex items-center space-x-1 hover:text-[#ff001e] transition-colors cursor-pointer"
            title="Global Quick Search"
          >
            <kbd className="bg-black text-white px-1.5 py-0.2 rounded font-mono-tech text-[10px] font-bold">
              /
            </kbd>
            <span className="tracking-wider uppercase">SEARCH</span>
          </button>

          <button
            type="button"
            onClick={handleToggleHud}
            className="flex items-center space-x-1 hover:text-[#ff001e] transition-colors cursor-pointer"
            title="Toggle Right Telemetry HUD"
          >
            <kbd className="bg-black text-white px-1.5 py-0.2 rounded font-mono-tech text-[10px] font-bold">
              TAB
            </kbd>
            <span className="tracking-wider uppercase">HUD</span>
          </button>

          <div className="flex items-center space-x-1 text-gray-700">
            <kbd className="bg-black text-white px-1.5 py-0.2 rounded font-mono-tech text-[10px] font-bold">
              M
            </kbd>
            <span className="tracking-wider uppercase">MUTE</span>
          </div>
        </div>

        {/* Right Shoulder Navigation Shortcut Cues */}
        <div className="flex items-center space-x-3 text-xs font-mono-tech hidden lg:flex">
          <div className="flex items-center space-x-1">
            <span className="bg-black text-white px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-tech">
              L1
            </span>
            <span className="bg-black text-white px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-tech">
              R1
            </span>
            <span className="font-condensed font-bold text-xs uppercase ml-1">CYCLE VIEW</span>
          </div>
          <span className="text-gray-300">|</span>
          <div className="flex items-center space-x-1 text-gray-700">
            <span className="bg-gray-200 border border-black px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-tech">
              L2
            </span>
            <span className="font-condensed font-bold text-xs uppercase">TOP</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
