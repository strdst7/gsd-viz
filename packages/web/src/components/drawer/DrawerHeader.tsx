import React, { useState } from 'react';
import {
  FileText,
  Code,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  X,
  MessageSquare,
} from 'lucide-react';

export type ViewMode = 'rendered' | 'raw';

export interface DrawerHeaderProps {
  filePath: string;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  isFullScreen: boolean;
  onToggleFullScreen: () => void;
  rawContent: string;
  onClose: () => void;
  isCollabOpen?: boolean;
  onToggleCollab?: () => void;
  commentCount?: number;
}

export const DrawerHeader: React.FC<DrawerHeaderProps> = ({
  filePath,
  viewMode,
  onViewModeChange,
  isFullScreen,
  onToggleFullScreen,
  rawContent,
  onClose,
  isCollabOpen = false,
  onToggleCollab,
  commentCount = 0,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy document content:', err);
    }
  };

  const fileName = filePath.split(/[/\\]/).pop() || filePath;

  return (
    <div className="p-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/90 select-none">
      {/* File Details */}
      <div className="flex items-center space-x-2.5 truncate max-w-[45%]">
        <FileText className="h-4 w-4 text-cyan-400 shrink-0" />
        <div className="truncate">
          <span className="text-xs font-semibold text-slate-100 truncate block">
            {fileName}
          </span>
          <span className="text-[10px] font-mono text-slate-500 truncate block" title={filePath}>
            {filePath}
          </span>
        </div>
      </div>

      {/* Center View Mode Toggle Tabs */}
      <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
        <button
          type="button"
          onClick={() => onViewModeChange('rendered')}
          className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
            viewMode === 'rendered'
              ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="h-3 w-3" />
          <span>Rendered</span>
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('raw')}
          className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
            viewMode === 'raw'
              ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Code className="h-3 w-3" />
          <span>Raw Source</span>
        </button>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center space-x-1.5">
        <button
          type="button"
          onClick={handleCopy}
          disabled={!rawContent}
          title="Copy raw markdown"
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors disabled:opacity-40"
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-400" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </button>

        {onToggleCollab && (
          <button
            type="button"
            onClick={onToggleCollab}
            title={isCollabOpen ? 'Hide Discussion' : 'Show Discussion & Annotations'}
            className={`relative p-1.5 rounded-md transition-colors flex items-center gap-1 ${
              isCollabOpen
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            {commentCount > 0 && (
              <span className="text-[10px] font-mono px-1 rounded-full bg-cyan-500 text-slate-950 font-bold">
                {commentCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleFullScreen}
          title={isFullScreen ? 'Exit fullscreen' : 'Expand to fullscreen'}
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
        >
          {isFullScreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </button>

        <div className="h-4 w-px bg-slate-800 mx-0.5" />

        <button
          type="button"
          onClick={onClose}
          title="Close drawer (Esc)"
          className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
