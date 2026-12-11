import React, { useState, useEffect } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import type { CreateAnnotationInput } from '@gsd-viz/shared';
import { Highlighter, MessageSquarePlus, X } from 'lucide-react';

export interface AnnotationOverlayProps {
  filePath: string;
  containerRef: React.RefObject<HTMLElement | null>;
}

export const AnnotationOverlay: React.FC<AnnotationOverlayProps> = ({
  filePath,
  containerRef,
}) => {
  const annotations = useProjectStore((s) => s.annotationsByFile[filePath] || []);
  const fetchAnnotations = useProjectStore((s) => s.fetchAnnotations);
  const addAnnotation = useProjectStore((s) => s.addAnnotation);

  const [selectionBox, setSelectionBox] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);

  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const [annotationNote, setAnnotationNote] = useState('');
  const [authorName] = useState('alice');

  useEffect(() => {
    if (filePath) {
      fetchAnnotations(filePath);
    }
  }, [filePath, fetchAnnotations]);

  // Listen to mouseup inside containerRef to capture text selection
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseUp = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) {
        if (!isPromptOpen) {
          setSelectionBox(null);
        }
        return;
      }

      const selectedText = selection.toString().trim();
      if (selectedText.length > 3) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();

        // Position pill relative to container
        const x = rect.left - containerRect.left + rect.width / 2;
        const y = rect.top - containerRect.top - 36;

        setSelectionBox({
          text: selectedText,
          x: Math.max(10, Math.min(containerRect.width - 120, x)),
          y: Math.max(10, y),
        });
      } else {
        if (!isPromptOpen) {
          setSelectionBox(null);
        }
      }
    };

    container.addEventListener('mouseup', handleMouseUp);
    return () => container.removeEventListener('mouseup', handleMouseUp);
  }, [containerRef, isPromptOpen]);

  // Highlight matches on rendered DOM elements
  useEffect(() => {
    const container = containerRef.current;
    if (!container || annotations.length === 0) return;

    // Remove existing highlights
    const existingHighlights = container.querySelectorAll('.gsd-annotation-highlight');
    existingHighlights.forEach((el) => {
      const parent = el.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(el.textContent || ''), el);
        parent.normalize();
      }
    });

    // Simple text search and underline for each active annotation target
    annotations.forEach((ann) => {
      if (!ann.anchor_target) return;
      const target = ann.anchor_target.trim();
      if (target.length < 3) return;

      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      let currentNode = walker.nextNode();

      while (currentNode) {
        const text = currentNode.nodeValue || '';
        const matchIndex = text.indexOf(target);

        if (matchIndex >= 0 && currentNode.parentElement && !currentNode.parentElement.closest('.gsd-annotation-highlight')) {
          const range = document.createRange();
          range.setStart(currentNode, matchIndex);
          range.setEnd(currentNode, matchIndex + target.length);

          const span = document.createElement('span');
          span.className =
            'gsd-annotation-highlight underline decoration-amber-400 decoration-2 underline-offset-4 bg-amber-400/10 hover:bg-amber-400/20 rounded cursor-pointer transition-colors';
          span.title = `Annotation by ${ann.author}: "${ann.text}"`;
          span.setAttribute('data-annotation-id', ann.id);

          try {
            range.surroundContents(span);
          } catch {
            // Ignore range boundary conflicts across multiple elements
          }
          break;
        }
        currentNode = walker.nextNode();
      }
    });
  }, [annotations, containerRef]);

  const handleCreateAnnotation = async () => {
    if (!selectionBox || !annotationNote.trim()) return;

    const input: CreateAnnotationInput = {
      file_path: filePath,
      anchor_type: 'node',
      anchor_target: selectionBox.text,
      text: annotationNote.trim(),
      author: authorName,
    };

    await addAnnotation(input);
    setAnnotationNote('');
    setIsPromptOpen(false);
    setSelectionBox(null);

    // Clear document selection
    window.getSelection()?.removeAllRanges();
  };

  return (
    <>
      {/* Floating Tooltip Pill */}
      {selectionBox && !isPromptOpen && (
        <div
          style={{
            left: `${selectionBox.x}px`,
            top: `${selectionBox.y}px`,
          }}
          className="absolute z-50 -translate-x-1/2 pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => setIsPromptOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-950 border border-cyan-400/40 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Highlighter className="w-3 h-3" />
            <span>Annotate</span>
          </button>
        </div>
      )}

      {/* Floating Prompt Box */}
      {selectionBox && isPromptOpen && (
        <div
          style={{
            left: `${selectionBox.x}px`,
            top: `${selectionBox.y + 40}px`,
          }}
          className="absolute z-50 -translate-x-1/2 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 space-y-2 pointer-events-auto animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
            <span className="flex items-center gap-1.5">
              <MessageSquarePlus className="w-3.5 h-3.5 text-cyan-400" />
              <span>Add Inline Annotation</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setIsPromptOpen(false);
                setSelectionBox(null);
              }}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-1.5 rounded bg-slate-950/80 border border-slate-800 text-[10px] text-slate-400 font-mono line-clamp-2 italic">
            "{selectionBox.text}"
          </div>

          <textarea
            value={annotationNote}
            onChange={(e) => setAnnotationNote(e.target.value)}
            placeholder="Write your note or feedback..."
            rows={2}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 resize-none font-sans"
            autoFocus
          />

          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsPromptOpen(false);
                setSelectionBox(null);
              }}
              className="px-2 py-0.5 text-xs text-slate-400 hover:text-white rounded"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!annotationNote.trim()}
              onClick={handleCreateAnnotation}
              className="px-2.5 py-0.5 bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs rounded transition-colors disabled:opacity-40"
            >
              Save
            </button>
          </div>
        </div>
      )}
    </>
  );
};
