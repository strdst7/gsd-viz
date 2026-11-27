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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeoutLight = activeTheme === 'wipeout' || activeTheme === 'wipeout_light';
  const isWipeoutDark = activeTheme === 'wipeout_dark';
  const isPaper = activeTheme === 'paper';
  const isLight = isWipeoutLight || isPaper;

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

  if (isWipeoutDark) {
    return (
      <div
        className={`markdown-body prose prose-invert prose-neutral max-w-none ${modeTypography}
          font-sans !text-white
          prose-headings:font-condensed prose-headings:font-black prose-headings:tracking-tight prose-headings:!text-white prose-headings:uppercase
          prose-h1:text-xl sm:prose-h1:text-2xl prose-h1:border-b-2 prose-h1:border-white prose-h1:pb-2 prose-h1:mb-3
          prose-h2:text-base sm:prose-h2:text-lg prose-h2:border-b-2 prose-h2:border-white prose-h2:pb-1.5 prose-h2:mt-5 prose-h2:mb-2.5
          prose-h3:text-sm sm:prose-h3:text-base prose-h3:mt-4 prose-h3:mb-2 prose-h3:!text-[#ff001e]
          prose-p:!text-white prose-p:my-2.5
          prose-ul:my-2.5 prose-ul:pl-4 prose-li:my-1 prose-li:!text-white
          prose-strong:!text-white prose-strong:font-black
          prose-code:text-[11px] sm:prose-code:text-xs prose-code:bg-[#1a1d26] prose-code:border prose-code:border-neutral-700 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-none prose-code:!text-white prose-code:font-mono-tech
          prose-pre:bg-black prose-pre:border-2 prose-pre:border-white prose-pre:rounded-none prose-pre:p-3 prose-pre:my-3 prose-pre:text-white
          prose-table:border-collapse prose-table:my-3 prose-table:w-full prose-table:border-2 prose-table:border-white
          prose-th:border prose-th:border-white prose-th:bg-white prose-th:p-2 prose-th:text-left prose-th:!text-black prose-th:font-condensed prose-th:font-black prose-th:uppercase
          prose-td:border prose-td:border-neutral-700 prose-td:p-2 prose-td:!text-white
          prose-blockquote:border-l-4 prose-blockquote:border-[#ff001e] prose-blockquote:pl-3 prose-blockquote:italic prose-blockquote:!text-gray-200 prose-blockquote:bg-[#1a1d26] prose-blockquote:py-1
          prose-a:!text-[#ff001e] prose-a:underline hover:prose-a:!text-white
          ${className}`}
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />
    );
  }

  if (isWipeoutLight) {
    return (
      <div
        className={`markdown-body prose prose-neutral max-w-none ${modeTypography}
          font-sans !text-black
          prose-headings:font-condensed prose-headings:font-black prose-headings:tracking-tight prose-headings:!text-black prose-headings:uppercase
          prose-h1:text-xl sm:prose-h1:text-2xl prose-h1:border-b-2 prose-h1:border-black prose-h1:pb-2 prose-h1:mb-3
          prose-h2:text-base sm:prose-h2:text-lg prose-h2:border-b-2 prose-h2:border-black prose-h2:pb-1.5 prose-h2:mt-5 prose-h2:mb-2.5
          prose-h3:text-sm sm:prose-h3:text-base prose-h3:mt-4 prose-h3:mb-2 prose-h3:!text-[#ff001e]
          prose-p:!text-black prose-p:my-2.5
          prose-ul:my-2.5 prose-ul:pl-4 prose-li:my-1 prose-li:!text-black
          prose-strong:!text-black prose-strong:font-black
          prose-code:text-[11px] sm:prose-code:text-xs prose-code:bg-neutral-100 prose-code:border prose-code:border-neutral-300 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-none prose-code:!text-black prose-code:font-mono-tech
          prose-pre:bg-neutral-900 prose-pre:border-2 prose-pre:border-black prose-pre:rounded-none prose-pre:p-3 prose-pre:my-3 prose-pre:text-white
          prose-table:border-collapse prose-table:my-3 prose-table:w-full prose-table:border-2 prose-table:border-black
          prose-th:border prose-th:border-black prose-th:bg-black prose-th:p-2 prose-th:text-left prose-th:text-white prose-th:font-condensed prose-th:font-black prose-th:uppercase
          prose-td:border prose-td:border-neutral-300 prose-td:p-2 prose-td:!text-black
          prose-blockquote:border-l-4 prose-blockquote:border-[#ff001e] prose-blockquote:pl-3 prose-blockquote:italic prose-blockquote:!text-neutral-800 prose-blockquote:bg-neutral-50 prose-blockquote:py-1
          prose-a:!text-[#ff001e] prose-a:underline hover:prose-a:!text-black
          ${className}`}
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />
    );
  }

  const proseInvert = isLight ? '' : 'prose-invert';

  return (
    <div
      style={{
        fontFamily: 'var(--theme-font-body, inherit)',
        borderRadius: 'var(--theme-corner-radius, 0px)',
      }}
      className={`markdown-body prose ${proseInvert} ${modeTypography}
        prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-inherit
        prose-h1:text-lg sm:prose-h1:text-xl prose-h1:border-b prose-h1:border-[var(--border-subtle)] prose-h1:pb-2 prose-h1:mb-3
        prose-h2:text-sm sm:prose-h2:text-base prose-h2:border-b prose-h2:border-[var(--border-subtle)]/60 prose-h2:pb-1 prose-h2:mt-4 prose-h2:mb-2
        prose-h3:text-xs sm:prose-h3:text-sm prose-h3:mt-3 prose-h3:mb-1.5 prose-h3:text-[var(--accent-primary)]
        prose-p:text-inherit prose-p:my-2.5
        prose-ul:my-2.5 prose-ul:pl-4 prose-li:my-1
        prose-code:text-[11px] sm:prose-code:text-xs prose-code:bg-[var(--bg-muted)] prose-code:px-1 prose-code:py-0.5 prose-code:text-[var(--accent-primary)]
        prose-pre:bg-[var(--bg-canvas)] prose-pre:border prose-pre:border-[var(--border-subtle)] prose-pre:p-3 prose-pre:my-3
        prose-table:border-collapse prose-table:my-3 prose-table:w-full
        prose-th:border prose-th:border-[var(--border-subtle)] prose-th:bg-[var(--bg-muted)]/80 prose-th:p-2 prose-th:text-left prose-th:text-[var(--text-primary)]
        prose-td:border prose-td:border-[var(--border-subtle)] prose-td:p-2 prose-td:text-[var(--text-muted)]
        prose-blockquote:border-l-2 prose-blockquote:border-[var(--accent-primary)] prose-blockquote:pl-3 prose-blockquote:italic prose-blockquote:text-[var(--text-muted)]
        prose-a:text-[var(--accent-primary)] prose-a:underline hover:prose-a:opacity-80
        ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
};
