import React, { useEffect, useState } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import { X, FileText, Loader2 } from 'lucide-react';

export const DocumentDrawer: React.FC = () => {
  const isDrawerOpen = useProjectStore((s) => s.isDrawerOpen);
  const selectedDocumentPath = useProjectStore((s) => s.selectedDocumentPath);
  const closeDrawer = useProjectStore((s) => s.closeDrawer);

  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isDrawerOpen || !selectedDocumentPath) {
      setContent('');
      setError(null);
      return;
    }

    let isCancelled = false;
    setLoading(true);
    setError(null);

    // Fetch parsed or raw document via /api/files endpoint if available
    const encodedPath = encodeURIComponent(selectedDocumentPath);
    fetch(`/api/files/${encodedPath}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load document (${res.status} ${res.statusText})`);
        }
        return res.text();
      })
      .then((text) => {
        if (!isCancelled) {
          setContent(text);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          setError(err.message || 'Error loading file content');
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [isDrawerOpen, selectedDocumentPath]);

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[540px] z-50 bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out">
      {/* Drawer Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
        <div className="flex items-center space-x-2 truncate">
          <FileText className="h-4 w-4 text-cyan-400 shrink-0" />
          <span className="text-xs font-mono font-medium text-slate-200 truncate">
            {selectedDocumentPath}
          </span>
        </div>
        <button
          type="button"
          onClick={closeDrawer}
          style={{ borderRadius: 'var(--theme-corner-radius, 0.375rem)' }}
          className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Drawer Content */}
      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs text-slate-300 bg-slate-950/50">
        {loading && (
          <div className="flex flex-col items-center justify-center h-48 space-y-2 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
            <span>Loading document preview...</span>
          </div>
        )}

        {error && (
          <div
            style={{ borderRadius: 'var(--theme-corner-radius, 0.5rem)' }}
            className="p-4 bg-rose-950/30 border border-rose-800/50 text-rose-300"
          >
            <p className="font-semibold text-xs mb-1">Preview Notice</p>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {error}
            </p>
            <p className="mt-2 text-[10px] text-slate-500">
              Document drawer viewer is wired to Fastify static / file streaming endpoint. Full interactive markdown renderer will be activated in Phase 2.
            </p>
          </div>
        )}

        {!loading && !error && content && (
          <pre className="whitespace-pre-wrap leading-relaxed selection:bg-cyan-500 selection:text-white">
            {content}
          </pre>
        )}
      </div>
    </div>
  );
};
