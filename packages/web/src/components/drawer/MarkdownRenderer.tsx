import React, { useEffect, useState } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { renderAndSanitizeMarkdown } from './markdown-utils.ts';
import { Loader2 } from 'lucide-react';

export interface MarkdownRendererProps {
  markdown: string;
  filePath?: string;
  className?: string;
  onHeadingsExtracted?: (headings: any[]) => void;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  markdown,
  filePath = '',
  className = '',
}) => {
  const uxMode = useProjectStore((s) => s.uxMode);
  const [sanitizedHtml, setSanitizedHtml] = useState<string>('');
  const [rendering, setRendering] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;
    setRendering(true);

    renderAndSanitizeMarkdown(markdown, filePath)
      .then((html) => {
        if (!isCancelled) {
          // Augment heading tags with id attributes matching slugified headings so TOC links jump correctly
          const parser = new DOMParser();
          const doc = parser.parseFromString(html, 'text/html');
          const headings = doc.querySelectorAll('h1, h2, h3');
          const seen = new Map<string, number>();

          headings.forEach((h) => {
            const raw = h.textContent || '';
            const baseSlug = raw
              .toLowerCase()
              .replace(/[^\w\s-]/g, '')
              .trim()
              .replace(/\s+/g, '-');
            const count = seen.get(baseSlug) || 0;
            seen.set(baseSlug, count + 1);
            const id = count === 0 ? baseSlug : `${baseSlug}-${count}`;
            h.setAttribute('id', id);
          });

          setSanitizedHtml(doc.body.innerHTML);
          setRendering(false);
        }
      })
      .catch((err) => {
        console.error('Error rendering markdown:', err);
        if (!isCancelled) {
          setSanitizedHtml('<p class="text-rose-400">Failed to render markdown content.</p>');
          setRendering(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [markdown]);

  if (rendering) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-400 space-x-2">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
        <span className="text-xs">Rendering markdown...</span>
      </div>
    );
  }

  // Dual UX Mode typography:
  // - Read mode: comfortable editorial typography, 65-75ch measure (max-w-[70ch] mx-auto), relaxed line-height (1.75 / leading-relaxed)
  // - Operate mode: dense tactical layout, text-xs, max-w-none
  const modeTypography =
    uxMode === 'read'
      ? 'text-sm sm:text-base leading-[1.75] max-w-[72ch] mx-auto font-serif-reading'
      : 'text-xs leading-relaxed max-w-none';

  return (
    <div
      className={`markdown-body prose prose-invert prose-slate ${modeTypography}
        prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-slate-100
        prose-h1:text-lg sm:prose-h1:text-xl prose-h1:border-b prose-h1:border-slate-800 prose-h1:pb-2 prose-h1:mb-3
        prose-h2:text-sm sm:prose-h2:text-base prose-h2:border-b prose-h2:border-slate-800/60 prose-h2:pb-1 prose-h2:mt-4 prose-h2:mb-2
        prose-h3:text-xs sm:prose-h3:text-sm prose-h3:mt-3 prose-h3:mb-1.5 prose-h3:text-cyan-400
        prose-p:text-slate-300 prose-p:my-2.5
        prose-ul:my-2.5 prose-ul:pl-4 prose-li:my-1
        prose-code:text-[11px] sm:prose-code:text-xs prose-code:bg-slate-800 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-cyan-300
        prose-pre:bg-slate-950 prose-pre:border prose-pre:border-slate-800 prose-pre:rounded-lg prose-pre:p-3 prose-pre:my-3
        prose-table:border-collapse prose-table:my-3 prose-table:w-full
        prose-th:border prose-th:border-slate-800 prose-th:bg-slate-900/80 prose-th:p-2 prose-th:text-left prose-th:text-slate-200
        prose-td:border prose-td:border-slate-800 prose-td:p-2 prose-td:text-slate-300
        prose-blockquote:border-l-2 prose-blockquote:border-cyan-500 prose-blockquote:pl-3 prose-blockquote:italic prose-blockquote:text-slate-400
        prose-a:text-cyan-400 prose-a:underline hover:prose-a:text-cyan-300
        ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
};
