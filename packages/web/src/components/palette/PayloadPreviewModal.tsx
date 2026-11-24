import React, { useState } from 'react';
import { X, Copy, Check, Terminal, Play, Sliders } from 'lucide-react';
import type { ActionItem } from '../../lib/actions-api.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';

export interface PayloadPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  action: ActionItem | null;
  onCopied?: (fullCommand: string) => void;
}

export const PayloadPreviewModal: React.FC<PayloadPreviewModalProps> = ({
  isOpen,
  onClose,
  action,
  onCopied,
}) => {
  const [flags, setFlags] = useState<Record<string, boolean | string>>({});
  const [copied, setCopied] = useState(false);

  if (!isOpen || !action) return null;

  const toggleFlag = (flagName: string) => {
    playTelemetrySound('click');
    setFlags((prev) => ({
      ...prev,
      [flagName]: !prev[flagName],
    }));
  };

  const handleStringFlag = (flagName: string, val: string) => {
    setFlags((prev) => ({
      ...prev,
      [flagName]: val,
    }));
  };

  // Build the complete command line
  let fullCommand = action.command;
  if (action.availableFlags) {
    for (const flag of action.availableFlags) {
      const val = flags[flag.name];
      if (flag.type === 'boolean' && val) {
        fullCommand += ` ${flag.name}`;
      } else if (flag.type === 'string' && val && String(val).trim()) {
        fullCommand += ` ${flag.name} ${val}`;
      }
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullCommand);
      setCopied(true);
      playTelemetrySound('victory');
      if (onCopied) onCopied(fullCommand);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]">
          <div className="flex items-center space-x-2.5">
            <Terminal className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="text-sm font-bold font-mono">Payload Preview & Parameters</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-all cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs font-mono">
          <div>
            <h4 className="font-bold text-[var(--text-primary)]">{action.title}</h4>
            <p className="text-[var(--text-muted)] text-[11px] mt-0.5">{action.description}</p>
          </div>

          {/* Configurable Flags */}
          {action.availableFlags && action.availableFlags.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">
                Available Flags & Options
              </span>
              <div className="space-y-2">
                {action.availableFlags.map((flag) => (
                  <div
                    key={flag.name}
                    className="flex items-center justify-between p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] gap-3"
                  >
                    <div className="flex-1">
                      <span className="font-bold text-[var(--text-primary)]">{flag.name}</span>
                      <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{flag.description}</p>
                    </div>

                    {flag.type === 'boolean' ? (
                      <button
                        type="button"
                        onClick={() => toggleFlag(flag.name)}
                        className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                          flags[flag.name]
                            ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {flags[flag.name] ? 'ENABLED' : 'OFF'}
                      </button>
                    ) : (
                      <input
                        type="text"
                        placeholder="value..."
                        value={String(flags[flag.name] || '')}
                        onChange={(e) => handleStringFlag(flag.name, e.target.value)}
                        className="w-24 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] font-mono"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Generated Command Box */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">
              Ready-to-Paste Prompt Payload
            </span>
            <div className="p-3 rounded-lg bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--accent-primary)] font-mono text-xs select-all break-all">
              {fullCommand}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)] flex items-center justify-between text-xs font-mono">
          <span className="text-[11px] text-[var(--text-muted)]">
            Paste into Antigravity, OpenCode, Pi, etc.
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-md font-bold transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-500 text-white'
                : 'bg-[var(--accent-primary)] text-white hover:opacity-90'
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Command'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
