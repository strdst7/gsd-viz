import React from 'react';
import { HeadingItem } from './markdown-utils.ts';
import { AlignLeft, Hash } from 'lucide-react';
import { useProjectStore } from '../../store/project-store.ts';

export interface TableOfContentsProps {
  headings: HeadingItem[];
  activeHeadingId?: string;
  onSelectHeading?: (id: string) => void;
}

export const TableOfContents: React.FC<TableOfContentsProps> = ({
  headings,
  activeHeadingId,
  onSelectHeading,
}) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout' || activeTheme === 'wipeout_light' || activeTheme === 'wipeout_dark';
  const isWipeoutDark = activeTheme === 'wipeout_dark';

  if (!headings || headings.length === 0) {
    return (
      <div className={`p-3 text-[11px] italic ${isWipeoutDark ? 'text-gray-400' : isWipeout ? 'text-neutral-400' : 'text-slate-500'}`}>
        No headings detected
      </div>
    );
  }

  const handleHeadingClick = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (onSelectHeading) {
      onSelectHeading(id);
      return;
    }

    // Default scroll to anchor in document (supporting both container scroll and global getElementById)
    let element = document.getElementById(id);
    if (!element) {
      try {
        element = document.querySelector(`[id="${CSS.escape(id)}"]`) as HTMLElement | null;
      } catch {
        // ignore selector escaping issues
      }
    }

    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <nav className="space-y-1 py-1 select-none" aria-label="Table of contents">
      <div
        className={`flex items-center space-x-1.5 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
          isWipeoutDark
            ? 'text-white font-condensed font-black'
            : isWipeout
            ? 'text-black font-condensed font-black'
            : 'text-[var(--text-muted)]'
        }`}
      >
        <AlignLeft className={`h-3 w-3 ${isWipeout ? 'text-[#ff001e]' : 'text-[var(--accent-primary)]'}`} />
        <span>Contents</span>
      </div>

      <div className="space-y-0.5 max-h-[calc(100vh-220px)] overflow-y-auto px-1">
        {headings.map((item) => {
          const isActive = activeHeadingId === item.id;
          const indentClass =
            item.level === 1
              ? 'pl-2.5 font-medium'
              : item.level === 2
              ? isWipeoutDark ? 'pl-5 text-gray-300' : isWipeout ? 'pl-5 text-neutral-600' : 'pl-5 text-[var(--text-muted)]'
              : isWipeoutDark ? 'pl-8 text-gray-400 text-[11px]' : isWipeout ? 'pl-8 text-neutral-500 text-[11px]' : 'pl-8 text-[var(--text-muted)] text-[11px]';

          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => handleHeadingClick(e, item.id)}
              style={{ borderRadius: 'var(--theme-corner-radius, 0.25rem)' }}
              className={`group flex items-center py-1 pr-2 text-xs transition-colors truncate ${indentClass} ${
                isActive
                  ? isWipeoutDark
                    ? 'bg-[#1a1d26] text-white font-bold border-l-2 border-[#ff001e]'
                    : isWipeout
                    ? 'bg-neutral-200 text-black font-bold border-l-2 border-[#ff001e]'
                    : 'bg-[var(--accent-glow)] text-[var(--accent-primary)] font-semibold border-l-2 border-[var(--accent-primary)]'
                  : isWipeoutDark
                  ? 'hover:bg-[#1a1d26] hover:text-white text-gray-300'
                  : isWipeout
                  ? 'hover:bg-neutral-100 hover:text-black text-neutral-700'
                  : 'hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] text-[var(--text-muted)]'
              }`}
              title={item.title}
            >
              <Hash
                className={`h-2.5 w-2.5 mr-1 shrink-0 ${
                  isWipeout
                    ? 'text-neutral-400 group-hover:text-[#ff001e]'
                    : 'text-[var(--text-muted)] group-hover:text-[var(--accent-primary)]'
                }`}
              />
              <span className="truncate">{item.title}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
};
