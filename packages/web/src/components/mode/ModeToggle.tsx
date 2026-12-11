import React from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { Zap, BookOpen } from 'lucide-react';

export const ModeToggle: React.FC = () => {
  const uxMode = useProjectStore((s) => s.uxMode);
  const setUXMode = useProjectStore((s) => s.setUXMode);

  return (
    <div
      role="radiogroup"
      aria-label="UX operational mode"
      className="flex items-center p-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] select-none shadow-inner"
    >
      {/* Operate Mode Option */}
      <button
        type="button"
        role="radio"
        aria-checked={uxMode === 'operate'}
        onClick={() => setUXMode('operate')}
        title="Operate Mode: High information density, compact layout, and metrics for tactical triage"
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150 cursor-pointer ${
          uxMode === 'operate'
            ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm border border-[var(--border-subtle)] font-semibold'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
        }`}
      >
        <Zap className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Operate</span>
      </button>

      {/* Read Mode Option */}
      <button
        type="button"
        role="radio"
        aria-checked={uxMode === 'read'}
        onClick={() => setUXMode('read')}
        title="Read Mode: Comfortable editorial typography (65-75ch measure) and relaxed layout for prose review"
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150 cursor-pointer ${
          uxMode === 'read'
            ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm border border-[var(--border-subtle)] font-semibold'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
        }`}
      >
        <BookOpen className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Read</span>
      </button>
    </div>
  );
};
