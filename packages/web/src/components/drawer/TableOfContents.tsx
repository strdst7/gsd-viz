import React from 'react';
import { HeadingItem } from './markdown-utils.ts';
import { AlignLeft, Hash } from 'lucide-react';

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
  if (!headings || headings.length === 0) {
    return (
      <div className="p-3 text-[11px] text-slate-500 italic">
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
    <nav className="space-y-1 py-1" aria-label="Table of contents">
      <div className="flex items-center space-x-1.5 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        <AlignLeft className="h-3 w-3 text-cyan-400" />
        <span>Contents</span>
      </div>

      <div className="space-y-0.5 max-h-[calc(100vh-220px)] overflow-y-auto px-1">
        {headings.map((item) => {
          const isActive = activeHeadingId === item.id;
          const indentClass =
            item.level === 1
              ? 'pl-2.5 font-medium'
              : item.level === 2
              ? 'pl-5 text-slate-400'
              : 'pl-8 text-slate-500 text-[11px]';

          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => handleHeadingClick(e, item.id)}
              className={`group flex items-center py-1 pr-2 rounded text-xs transition-colors truncate ${indentClass} ${
                isActive
                  ? 'bg-cyan-950/60 text-cyan-300 font-semibold border-l-2 border-cyan-400'
                  : 'hover:bg-slate-800/60 hover:text-slate-200 text-slate-300'
              }`}
              title={item.title}
            >
              <Hash className="h-2.5 w-2.5 mr-1 text-slate-600 group-hover:text-cyan-400 shrink-0" />
              <span className="truncate">{item.title}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
};
