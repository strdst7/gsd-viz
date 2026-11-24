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
import { useProjectStore } from '../../store/project-store.ts';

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
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout' || activeTheme === 'wipeout_light' || activeTheme === 'wipeout_dark';
  const isWipeoutDark = activeTheme === 'wipeout_dark';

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
    <div
      className={`p-3 border-b flex items-center justify-between select-none ${
        isWipeoutDark
          ? 'bg-[#12141a] border-white text-white'
          : isWipeout
          ? 'bg-neutral-100 border-black text-black'
          : 'bg-slate-950/90 border-slate-800 text-slate-100'
      }`}
    >
      {/* File Details */}
      <div className="flex items-center space-x-2.5 truncate max-w-[45%]">
        <FileText className={`h-4 w-4 shrink-0 ${isWipeout ? 'text-[#ff001e]' : 'text-cyan-400'}`} />
        <div className="truncate">
          <span
            className={`text-xs font-semibold truncate block ${
              isWipeoutDark
                ? 'text-white font-condensed font-black uppercase'
                : isWipeout
                ? 'text-black font-condensed font-black uppercase'
                : 'text-slate-100'
            }`}
          >
            {fileName}
          </span>
          <span
            className={`text-[10px] font-mono truncate block ${
              isWipeoutDark
                ? 'text-gray-400 font-mono-tech'
                : isWipeout
                ? 'text-neutral-500 font-mono-tech'
                : 'text-slate-500'
            }`}
            title={filePath}
          >
            {filePath}
          </span>
        </div>
      </div>

      {/* Center View Mode Toggle Tabs */}
      <div
        className={`flex items-center p-0.5 border ${
          isWipeoutDark
            ? 'bg-[#1a1d26] border-white text-white rounded-none'
            : isWipeout
            ? 'bg-white border-black rounded-none'
            : 'bg-slate-900 border-slate-800 rounded-lg'
        }`}
      >
        <button
          type="button"
          onClick={() => onViewModeChange('rendered')}
          className={`flex items-center space-x-1.5 px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'rendered'
              ? isWipeoutDark
                ? 'bg-white text-black font-extrabold'
                : isWipeout
                ? 'bg-black text-white font-bold'
                : 'bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm rounded-md'
              : isWipeoutDark
              ? 'text-gray-300 hover:text-white font-mono-tech'
              : isWipeout
              ? 'text-neutral-700 hover:text-black font-mono-tech'
              : 'text-slate-400 hover:text-slate-200 rounded-md'
          }`}
        >
          <FileText className="h-3 w-3" />
          <span>Rendered</span>
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('raw')}
          className={`flex items-center space-x-1.5 px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'raw'
              ? isWipeoutDark
                ? 'bg-white text-black font-extrabold'
                : isWipeout
                ? 'bg-black text-white font-bold'
                : 'bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm rounded-md'
              : isWipeoutDark
              ? 'text-gray-300 hover:text-white font-mono-tech'
              : isWipeout
              ? 'text-neutral-700 hover:text-black font-mono-tech'
              : 'text-slate-400 hover:text-slate-200 rounded-md'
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
          className={`p-1.5 transition-colors disabled:opacity-40 cursor-pointer ${
            isWipeoutDark
              ? 'text-gray-300 hover:text-white hover:bg-neutral-800 rounded-none'
              : isWipeout
              ? 'text-neutral-700 hover:text-black hover:bg-neutral-200 rounded-none'
              : 'rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80'
          }`}
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </button>

        {onToggleCollab && (
          <button
            type="button"
            onClick={onToggleCollab}
            title={isCollabOpen ? 'Hide Discussion' : 'Show Discussion & Annotations'}
            className={`relative p-1.5 transition-colors flex items-center gap-1 cursor-pointer ${
              isCollabOpen
                ? isWipeoutDark
                  ? 'bg-red-950 text-[#ff001e] border border-red-500 font-bold'
                  : isWipeout
                  ? 'bg-red-50 text-[#ff001e] border border-[#ff001e] font-bold'
                  : 'bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm rounded-md'
                : isWipeoutDark
                ? 'text-gray-300 hover:text-white hover:bg-neutral-800'
                : isWipeout
                ? 'text-neutral-700 hover:text-black hover:bg-neutral-200'
                : 'rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            {commentCount > 0 && (
              <span
                className={`text-[10px] font-mono px-1 font-bold ${
                  isWipeout
                    ? 'bg-[#ff001e] text-white rounded-none'
                    : 'rounded-full bg-cyan-500 text-slate-950'
                }`}
              >
                {commentCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleFullScreen}
          title={isFullScreen ? 'Exit fullscreen' : 'Expand to fullscreen'}
          className={`p-1.5 transition-colors cursor-pointer ${
            isWipeoutDark
              ? 'text-gray-300 hover:text-white hover:bg-neutral-800 rounded-none'
              : isWipeout
              ? 'text-neutral-700 hover:text-black hover:bg-neutral-200 rounded-none'
              : 'rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80'
          }`}
        >
          {isFullScreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </button>

        <div className={`h-4 w-px mx-0.5 ${isWipeoutDark ? 'bg-neutral-700' : isWipeout ? 'bg-neutral-300' : 'bg-slate-800'}`} />

        <button
          type="button"
          onClick={onClose}
          title="Close drawer (Esc)"
          className={`p-1.5 transition-colors cursor-pointer ${
            isWipeoutDark
              ? 'text-gray-300 hover:text-[#ff001e] hover:bg-red-950 rounded-none'
              : isWipeout
              ? 'text-neutral-700 hover:text-[#ff001e] hover:bg-red-50 rounded-none'
              : 'rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800/80'
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
