import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { DrawerHeader, ViewMode } from './DrawerHeader.tsx';
import { TableOfContents } from './TableOfContents.tsx';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { extractHeadingsFromMarkdown } from './markdown-utils.ts';
import { CommentThread } from '../collab/CommentThread.tsx';
import { AnnotationOverlay } from '../collab/AnnotationOverlay.tsx';
import { Loader2, AlertCircle } from 'lucide-react';

export const MarkdownDrawer: React.FC = () => {
  const isDrawerOpen = useProjectStore((s) => s.isDrawerOpen);
  const selectedDocumentPath = useProjectStore((s) => s.selectedDocumentPath);
  const closeDrawer = useProjectStore((s) => s.closeDrawer);

  const activeCollabPanelOpen = useProjectStore((s) => s.activeCollabPanelOpen);
  const toggleCollabPanel = useProjectStore((s) => s.toggleCollabPanel);
  const commentsByEntity = useProjectStore((s) => s.commentsByEntity);
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout' || activeTheme === 'wipeout_light' || activeTheme === 'wipeout_dark';
  const isWipeoutDark = activeTheme === 'wipeout_dark';

  const contentContainerRef = useRef<HTMLDivElement>(null);

  const [rawContent, setRawContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('rendered');
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  // Compute entityType and entityId for document comments
  const entityType = 'doc';
  const entityId = selectedDocumentPath || 'unknown';
  const commentKey = `${entityType}:${entityId}`;
  const docComments = commentsByEntity[commentKey] || [];

  // Esc key listener to close drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawerOpen) {
        closeDrawer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  // Fetch document content via /api/content (or fallback /api/file)
  useEffect(() => {
    if (!isDrawerOpen || !selectedDocumentPath) {
      setRawContent('');
      setError(null);
      return;
    }

    let isCancelled = false;
    setLoading(true);
    setError(null);

    const encodedPath = encodeURIComponent(selectedDocumentPath);
    fetch(`/api/content?path=${encodedPath}`)
      .then(async (res) => {
        if (!res.ok) {
          // If 404 on /api/content, try /api/file
          const fallbackRes = await fetch(`/api/file?path=${encodedPath}`);
          if (!fallbackRes.ok) {
            const errJson = await fallbackRes.json().catch(() => ({}));
            throw new Error(errJson.error || `HTTP ${fallbackRes.status}: ${fallbackRes.statusText}`);
          }
          return fallbackRes.json();
        }
        return res.json();
      })
      .then((data) => {
        if (!isCancelled) {
          setRawContent(data.content ?? '');
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          setError(err.message || 'Failed to load file content');
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [isDrawerOpen, selectedDocumentPath]);

  // Extract headings for Table of Contents
  const headings = useMemo(() => {
    if (!rawContent) return [];
    return extractHeadingsFromMarkdown(rawContent, selectedDocumentPath || undefined);
  }, [rawContent, selectedDocumentPath]);

  if (!isDrawerOpen || !selectedDocumentPath) return null;

  // Drawer width adaptation:
  // If collab panel open: widen drawer to accommodate side-by-side discussion rail
  const drawerWidthClass = isFullScreen
    ? 'w-full'
    : activeCollabPanelOpen
    ? 'w-full md:w-[920px] lg:w-[1100px] xl:w-[1240px] max-w-[98vw]'
    : 'w-full md:w-[720px] lg:w-[850px]';

  return (
    <>
      {/* Backdrop overlay for outside click to close drawer */}
      <div
        className="fixed inset-0 bg-black/50 z-40 transition-opacity backdrop-blur-[2px]"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <div
        className={`fixed inset-y-0 right-0 z-50 shadow-2xl flex flex-col transition-all duration-300 ease-in-out ${
          isWipeoutDark
            ? 'bg-[#0b0c10] border-l-2 border-white text-white'
            : isWipeout
            ? 'bg-white border-l-2 border-black text-black'
            : 'bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] text-[var(--text-primary)]'
        } ${drawerWidthClass}`}
      >
        {/* Header */}
        <DrawerHeader
          filePath={selectedDocumentPath}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          isFullScreen={isFullScreen}
          onToggleFullScreen={() => setIsFullScreen((prev) => !prev)}
          rawContent={rawContent}
          onClose={closeDrawer}
          isCollabOpen={activeCollabPanelOpen}
          onToggleCollab={() => toggleCollabPanel()}
          commentCount={docComments.length}
        />

        {/* Drawer Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left TOC rail - visible only in rendered mode if headings exist */}
          {viewMode === 'rendered' && headings.length > 0 && !loading && !error && (
            <aside
              className={`p-2 overflow-y-auto hidden sm:block shrink-0 transition-all w-48 lg:w-56 border-r ${
                isWipeoutDark
                  ? 'bg-[#12141a] border-neutral-700 text-white'
                  : isWipeout
                  ? 'bg-neutral-50 border-neutral-200'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-muted)]/30'
              }`}
            >
              <TableOfContents headings={headings} />
            </aside>
          )}

          {/* Main Content Area */}
          <div
            ref={contentContainerRef}
            className={`relative flex-1 overflow-y-auto font-sans transition-all p-6 select-text ${
              isWipeoutDark
                ? 'bg-[#0b0c10] text-white'
                : isWipeout
                ? 'bg-white text-black'
                : 'bg-slate-950/60 text-slate-100'
            }`}
          >
          {loading && (
            <div className={`flex flex-col items-center justify-center h-64 space-y-3 ${isWipeoutDark ? 'text-white' : isWipeout ? 'text-black' : 'text-slate-400'}`}>
              <Loader2 className={`h-7 w-7 animate-spin ${isWipeout ? 'text-[#ff001e]' : 'text-cyan-400'}`} />
              <span className={`text-xs font-mono ${isWipeout ? 'font-bold font-mono-tech' : ''}`}>Retrieving document from workspace...</span>
            </div>
          )}

          {error && (
            <div
              style={{ borderRadius: 'var(--theme-corner-radius, 0.75rem)' }}
              className={`p-4 border space-y-2 ${
                isWipeoutDark
                  ? 'bg-red-950 border-2 border-[#ff001e] text-white rounded-none'
                  : isWipeout
                  ? 'bg-red-50 border-2 border-[#ff001e] text-black rounded-none'
                  : 'bg-rose-950/30 border-rose-800/60 text-rose-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <AlertCircle className={`h-4 w-4 shrink-0 ${isWipeout ? 'text-[#ff001e]' : 'text-rose-400'}`} />
                <span className={`font-semibold text-xs ${isWipeout ? 'font-condensed font-bold uppercase' : ''}`}>Error Loading Document</span>
              </div>
              <p className={`text-xs font-mono ${isWipeout ? 'font-bold' : 'text-slate-400'}`}>{error}</p>
              <p className={`text-[11px] ${isWipeoutDark ? 'text-gray-300' : isWipeout ? 'text-neutral-800 font-medium' : 'text-slate-500'}`}>
                Ensure the file exists inside the active workspace and has not been moved or deleted.
              </p>
            </div>
          )}

          {!loading && !error && (
            <>
              {viewMode === 'rendered' ? (
                <>
                  <MarkdownRenderer markdown={rawContent} filePath={selectedDocumentPath} />
                  <AnnotationOverlay
                    filePath={selectedDocumentPath}
                    containerRef={contentContainerRef}
                  />
                </>
              ) : (
                <div
                  style={{ borderRadius: 'var(--theme-corner-radius, 0.75rem)' }}
                  className={`font-mono text-xs p-4 border overflow-x-auto ${
                    isWipeoutDark
                      ? 'bg-black text-white border-2 border-white rounded-none'
                      : isWipeout
                      ? 'bg-neutral-900 text-white border-2 border-black rounded-none'
                      : 'text-[var(--text-primary)] bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
                  }`}
                >
                  <pre className="whitespace-pre-wrap leading-relaxed selection:bg-[#ff001e] selection:text-white">
                    {rawContent}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Collapsible Collaboration Rail */}
        {activeCollabPanelOpen && (
          <aside
            className={`w-80 lg:w-96 border-l flex flex-col shrink-0 animate-in slide-in-from-right duration-200 ${
              isWipeoutDark
                ? 'border-white bg-[#12141a] text-white'
                : isWipeout
                ? 'border-black bg-white text-black'
                : 'border-slate-800 bg-slate-950/90 text-slate-100'
            }`}
          >
            <CommentThread
              entityType={entityType}
              entityId={entityId}
              className="flex-1"
            />
          </aside>
        )}
      </div>
    </div>
    </>
  );
};
