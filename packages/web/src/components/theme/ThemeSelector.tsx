import React, { useState, useRef, useEffect } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { THEMES, type AppTheme } from './theme-types.ts';
import { Palette, Check } from 'lucide-react';

export const ThemeSelector: React.FC = () => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const setTheme = useProjectStore((s) => s.setTheme);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentTheme = THEMES.find((t) => t.id === activeTheme) || THEMES[2]; // fallback to obsidian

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
    setTheme(id);
    setIsOpen(false);
  };

  return (
    <div className="relative select-none" ref={containerRef}>
      {/* Dropdown trigger button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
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

      {/* Dropdown menu list */}
      {isOpen && (
        <div
          role="listbox"
          aria-label="Available themes"
          className="absolute right-0 mt-1.5 w-60 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-2xl z-[60] animate-in fade-in zoom-in-95 duration-100"
          style={{ backdropFilter: 'blur(12px)' }}
        >
          <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)]/50 mb-1">
            Visual Theme
          </div>

          <div className="space-y-0.5">
            {THEMES.map((theme) => {
              const isSelected = theme.id === activeTheme;
              return (
                <button
                  key={theme.id}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(theme.id)}
                  type="button"
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--bg-muted)] text-[var(--text-primary)] font-medium border border-[var(--border-subtle)]'
                      : 'hover:bg-[var(--bg-muted)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 truncate">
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

                    <div className="flex flex-col truncate">
                      <span className="truncate text-xs">{theme.name}</span>
                      <span className="text-[10px] text-[var(--text-muted)] truncate max-w-[130px]">
                        {theme.description}
                      </span>
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0 ml-1.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
