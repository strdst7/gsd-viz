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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isDark = activeTheme === 'wipeout_dark';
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
      className={`w-full py-2 px-4 md:px-8 z-30 font-mono-tech text-xs select-none transition-colors border-t-2 ${
        isDark
          ? 'bg-[#12141a] border-white text-white'
          : 'bg-white border-black text-black'
      } ${className}`}
      role="contentinfo"
      aria-label="Controller Hotkey and Telemetry Strip"
    >
      <div className="max-w-[1720px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3 font-condensed font-bold text-sm">
        {/* Left Telemetry Cluster */}
        <div
          className={`flex items-center space-x-3 text-xs font-mono-tech ${
            isDark ? 'text-gray-300' : 'text-gray-700'
          }`}
        >
          <div className="flex items-center space-x-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'
              }`}
            />
            <span className={`font-bold uppercase ${isDark ? 'text-white' : 'text-black'}`}>
              {isConnected ? 'SSE STREAM: CONNECTED' : `SSE: ${connectionState.toUpperCase()}`}
            </span>
          </div>
          <span className={isDark ? 'text-neutral-700' : 'text-gray-300'}>|</span>
          <div className="flex items-center space-x-1">
            <span className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>{packetCount}</span>
            <span className={`${isDark ? 'text-gray-400' : 'text-gray-500'} hidden sm:inline`}>EVENTS</span>
          </div>
          <span className={isDark ? 'text-neutral-700' : 'text-gray-300'}>|</span>
          <div className="flex items-center space-x-1">
            <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>LAT:</span>
            <span className={`font-bold font-mono-tech ${isDark ? 'text-white' : 'text-black'}`}>{latencyMs}</span>
          </div>
        </div>

        {/* Center Controller Legend */}
        <div className="flex items-center space-x-4 md:space-x-6 flex-wrap justify-center text-xs">
          {/* Wipeout 4-dot Navigation Glyph */}
          <div className="flex items-center space-x-1">
            <div className="flex space-x-0.5">
              <span className={`w-1.5 h-1.5 rounded-full inline-block ${isDark ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1.5 h-1.5 rounded-full inline-block ${isDark ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1.5 h-1.5 rounded-full inline-block ${isDark ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1.5 h-1.5 rounded-full inline-block ${isDark ? 'bg-white' : 'bg-black'}`} />
            </div>
            <span
              className={`tracking-widest uppercase ml-1 font-mono-tech text-[10px] ${
                isDark ? 'text-gray-400' : 'text-gray-600'
              }`}
            >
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
            <kbd
              className={`px-1.5 py-0.2 rounded font-mono-tech text-[10px] font-bold ${
                isDark ? 'bg-white text-black font-extrabold' : 'bg-black text-white'
              }`}
            >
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
            <kbd
              className={`px-1.5 py-0.2 rounded font-mono-tech text-[10px] font-bold ${
                isDark ? 'bg-white text-black font-extrabold' : 'bg-black text-white'
              }`}
            >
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
            <kbd
              className={`px-1.5 py-0.2 rounded font-mono-tech text-[10px] font-bold ${
                isDark ? 'bg-white text-black font-extrabold' : 'bg-black text-white'
              }`}
            >
              TAB
            </kbd>
            <span className="tracking-wider uppercase">HUD</span>
          </button>

          <div
            className={`flex items-center space-x-1 ${
              isDark ? 'text-gray-300' : 'text-gray-700'
            }`}
          >
            <kbd
              className={`px-1.5 py-0.2 rounded font-mono-tech text-[10px] font-bold ${
                isDark ? 'bg-white text-black font-extrabold' : 'bg-black text-white'
              }`}
            >
              M
            </kbd>
            <span className="tracking-wider uppercase">MUTE</span>
          </div>
        </div>

        {/* Right Keyboard Shortcut Cues */}
        <div className="flex items-center space-x-3 text-xs font-mono-tech hidden lg:flex">
          <div className="flex items-center space-x-1">
            <kbd
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-tech ${
                isDark ? 'bg-white text-black font-extrabold' : 'bg-black text-white'
              }`}
            >
              1-8
            </kbd>
            <span className="font-condensed font-bold text-xs uppercase ml-1">CYCLE VIEW</span>
          </div>
          <span className={isDark ? 'text-neutral-700' : 'text-gray-300'}>|</span>
          <div
            className={`flex items-center space-x-1 ${
              isDark ? 'text-gray-300' : 'text-gray-700'
            }`}
          >
            <kbd
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-tech border ${
                isDark ? 'bg-black border-white text-white' : 'bg-gray-200 border-black text-black'
              }`}
            >
              ESC
            </kbd>
            <span className="font-condensed font-bold text-xs uppercase">RESET</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
