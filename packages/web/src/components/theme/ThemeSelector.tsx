import React, { useState, useRef, useEffect } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { THEMES, THEME_CATEGORIES, type AppTheme } from './theme-types.ts';
import { Palette, Check, ChevronDown, Compass } from 'lucide-react';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { GeometryPreviewStation } from './GeometryPreviewStation.tsx';

export interface ThemeSelectorProps {
  variant?: 'standard' | 'wipeout';
  className?: string;
  activeTheme?: AppTheme;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  variant = 'standard',
  className = '',
  activeTheme: propActiveTheme,
}) => {
  const storeActiveTheme = useProjectStore((s) => s.activeTheme);
  const activeTheme = propActiveTheme ?? storeActiveTheme;
  const setTheme = useProjectStore((s) => s.setTheme);
  const [isOpen, setIsOpen] = useState(false);
  const [isStationOpen, setIsStationOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isWipeoutLayout =
    variant === 'wipeout' ||
    activeTheme === 'wipeout' ||
    activeTheme === 'wipeout_light' ||
    activeTheme === 'wipeout_dark';

  const isDark =
    activeTheme === 'wipeout_dark' ||
    THEMES.find((t) => t.id === activeTheme)?.isDark;

  const currentTheme =
    THEMES.find((t) => t.id === activeTheme) ||
    (activeTheme === 'wipeout'
      ? THEMES.find((t) => t.id === 'wipeout_light')
      : null) ||
    THEMES[2]; // fallback to obsidian

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (id: AppTheme) => {
    playTelemetrySound('nav');
    setTheme(id);
    setIsOpen(false);
  };

  const toggleDropdown = () => {
    playTelemetrySound('click');
    setIsOpen((prev) => !prev);
  };

  return (
    <div className={`relative select-none ${className}`} ref={containerRef}>
      {/* Wipeout Chamfered Telemetry Button vs Standard Dropdown trigger button */}
      {isWipeoutLayout ? (
        <button
          type="button"
          onClick={toggleDropdown}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label="Select theme"
          title={`Active Theme: ${currentTheme.name} (Click to change)`}
          className={`flex items-center space-x-2 px-3 py-1 rounded transition-colors cursor-pointer border ${
            isDark
              ? 'bg-neutral-900 border-neutral-700 hover:border-white text-white'
              : 'bg-black border-black hover:bg-neutral-900 text-white'
          }`}
        >
          <span className="text-[10px] text-gray-400 font-mono-tech tracking-wider uppercase">
            THEME:
          </span>
          <span className="text-xs font-bold tracking-wider text-[#ff001e] font-mono-tech uppercase">
            {currentTheme.name.toUpperCase()}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
              isOpen ? 'rotate-180 text-white' : ''
            }`}
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={toggleDropdown}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label="Select theme"
          title={`Current Theme: ${currentTheme.name}`}
          className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] transition-all shadow-sm cursor-pointer focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
        >
          <Palette className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span className="hidden sm:inline font-medium tracking-tight">
            {currentTheme.name}
          </span>
          {/* Color preview swatch dot */}
          <span
            className="h-2.5 w-2.5 rounded-full border border-black/30 shadow-sm"
            style={{ backgroundColor: currentTheme.accentColor }}
          />
        </button>
      )}

      {/* Dropdown menu list */}
      {isOpen && (
        <div
          role="listbox"
          aria-label="Available themes"
          className={`absolute right-0 mt-1.5 w-64 rounded-xl shadow-2xl z-[70] animate-in fade-in zoom-in-95 duration-100 ${
            isWipeoutLayout
              ? isDark
                ? 'bg-[#12141a] border-2 border-white text-white p-2'
                : 'bg-white border-2 border-black text-black p-2'
              : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5'
          }`}
          style={{ backdropFilter: 'blur(12px)' }}
        >
          <div
            className={`px-2 py-1.5 text-[10px] uppercase tracking-wider border-b mb-1.5 flex items-center justify-between ${
              isWipeoutLayout
                ? isDark
                  ? 'font-mono-tech text-gray-400 border-neutral-700'
                  : 'font-mono-tech text-gray-600 border-neutral-300'
                : 'font-mono text-[var(--text-muted)] border-[var(--border-subtle)]/50'
            }`}
          >
            <span>VISUAL THEMES</span>
            <span className="text-[9px] text-[#ff001e] font-mono-tech font-bold">
              {THEMES.length} INSTALLED
            </span>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto pr-0.5">
            {THEME_CATEGORIES.map((category) => {
              const categoryThemes = category.themeIds
                .map((id) => THEMES.find((t) => t.id === id))
                .filter((t): t is (typeof THEMES)[number] => Boolean(t));

              return (
                <div key={category.id} className="space-y-1">
                  <div className="px-2 pt-1 pb-0.5 text-[9px] font-bold tracking-wider uppercase text-[var(--accent-primary)] opacity-80 flex items-center justify-between">
                    <span>{category.label}</span>
                    <span className="text-[8px] opacity-60">({categoryThemes.length})</span>
                  </div>
                  {categoryThemes.map((theme) => {
                    const isSelected =
                      theme.id === activeTheme ||
                      (activeTheme === 'wipeout' && theme.id === 'wipeout_light');

                    return (
                      <button
                        key={theme.id}
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(theme.id)}
                        type="button"
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                          isWipeoutLayout
                            ? isSelected
                              ? isDark
                                ? 'bg-neutral-800 text-white font-bold border border-white'
                                : 'bg-neutral-100 text-black font-bold border-2 border-black'
                              : isDark
                              ? 'hover:bg-neutral-800/80 text-gray-300 hover:text-white border border-transparent'
                              : 'hover:bg-neutral-100 text-neutral-800 hover:text-black border border-transparent'
                            : isSelected
                            ? 'bg-[var(--bg-muted)] text-[var(--text-primary)] font-medium border border-[var(--border-subtle)]'
                            : 'hover:bg-[var(--bg-muted)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5 truncate min-w-0">
                          {/* Swatch preview: Canvas bg + Accent dot */}
                          <div
                            className="h-5 w-5 rounded-md flex items-center justify-center border border-white/20 shadow-inner shrink-0"
                            style={{ backgroundColor: theme.previewColor }}
                          >
                            <div
                              className="h-2 w-2 rounded-full shadow-sm"
                              style={{ backgroundColor: theme.accentColor }}
                            />
                          </div>

                          <div className="flex flex-col truncate min-w-0">
                            <div className="flex items-center space-x-1.5">
                              <span className="truncate text-xs font-semibold">
                                {theme.name}
                              </span>
                              <span className="text-[8px] font-mono uppercase tracking-wider px-1 py-0.5 rounded border border-[var(--border-subtle)]/70 opacity-75 shrink-0">
                                {theme.geometry}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] truncate max-w-[140px] ${
                                isWipeoutLayout
                                  ? isDark
                                    ? 'text-gray-400'
                                    : 'text-gray-600'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {theme.description}
                            </span>
                          </div>
                        </div>

                        {isSelected && (
                          <Check className="h-4 w-4 text-[#ff001e] shrink-0 ml-1.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Geometry Preview Station Trigger */}
          <div className="pt-2 mt-1 border-t border-[var(--border-subtle)]/50">
            <button
              type="button"
              onClick={() => {
                playTelemetrySound('click');
                setIsOpen(false);
                setIsStationOpen(true);
              }}
              className="w-full flex items-center justify-center space-x-2 px-3 py-1.5 rounded-lg bg-[var(--bg-muted)] hover:bg-[var(--accent-primary)] hover:text-white border border-[var(--border-subtle)] text-xs font-mono font-medium transition-all cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Geometry Station</span>
            </button>
          </div>
        </div>
      )}

      {/* Geometry Preview Station Modal */}
      <GeometryPreviewStation
        isOpen={isStationOpen}
        onClose={() => setIsStationOpen(false)}
      />
    </div>
  );
};
