import React, { useState } from 'react';
import { X, PlusCircle, AlertTriangle, Layers, ArrowDown, CornerDownRight } from 'lucide-react';
import { mutatePhase } from '../../lib/workbench-api.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import { ChamferCard } from '../ui/morph/index.ts';

export interface CreatePhaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultPosition?: number;
}

export const CreatePhaseModal: React.FC<CreatePhaseModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultPosition,
}) => {
  const [name, setName] = useState('');
  const [actionType, setActionType] = useState<'add' | 'insert'>('add');
  const [position, setPosition] = useState<number>(defaultPosition || 24);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  // Generate slug preview
  const slugPreview = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setLoading(true);
      setErrorMsg(null);
      playTelemetrySound('click');

      await mutatePhase({
        action: actionType,
        name: name.trim(),
        position: actionType === 'insert' ? Number(position) : undefined,
      });

      playTelemetrySound('victory');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create phase');
      playTelemetrySound('alert');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-phase-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-none"
    >
      <div className="relative w-full max-w-md flex flex-col text-[var(--text-primary)] shadow-2xl">
        {/* Decoupled Background Visual Shell */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <ChamferCard
            cutSize={10}
            corner="bottom-right"
            className="w-full h-full border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          />
        </div>

        {/* Foreground Content */}
        <div className="relative z-10 flex flex-col flex-1 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]">
            <div className="flex items-center space-x-2.5">
              <PlusCircle className="h-4 w-4 text-[var(--accent-primary)]" />
              <h3 id="create-phase-title" className="text-sm font-bold font-mono">Create Roadmap Phase</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-all cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs font-mono">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {errorMsg}
            </div>
          )}

          {/* Phase Title Input */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider block">
              Phase Name / Title *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Real-Time Telemetry Graph Streaming"
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] font-mono"
            />
            {slugPreview && (
              <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1 mt-1">
                <CornerDownRight className="h-3 w-3" /> Slug: {slugPreview}
              </span>
            )}
          </div>

          {/* Position Selector */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
            <label className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider block">
              Placement Position
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActionType('add')}
                className={`py-2 px-3 rounded-lg border text-left transition-all cursor-pointer ${
                  actionType === 'add'
                    ? 'bg-[var(--accent-primary)]/10 border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold'
                    : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <div className="text-[11px]">Append to End</div>
                <div className="text-[9px] opacity-75">phase add</div>
              </button>

              <button
                type="button"
                onClick={() => setActionType('insert')}
                className={`py-2 px-3 rounded-lg border text-left transition-all cursor-pointer ${
                  actionType === 'insert'
                    ? 'bg-[var(--accent-primary)]/10 border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold'
                    : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <div className="text-[11px]">Insert At Position</div>
                <div className="text-[9px] opacity-75">phase insert</div>
              </button>
            </div>

            {actionType === 'insert' && (
              <div className="mt-2 flex items-center space-x-2">
                <span className="text-[11px] text-[var(--text-muted)]">Insert before phase:</span>
                <input
                  type="number"
                  min="1"
                  value={position}
                  onChange={(e) => setPosition(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] font-mono"
                />
              </div>
            )}
          </div>

          {/* Safety Confirmation Warning */}
          <div className="p-3 rounded-lg border border-amber-500/20 bg-amber-500/10 flex items-start space-x-2.5 text-[11px] text-amber-400">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Safety Notice</span>
              This writes directly to <code className="bg-black/30 px-1 py-0.2 rounded">.planning/ROADMAP.md</code> using deterministic `gsd-tools` logic. All existing dependencies are preserved.
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] text-[var(--text-muted)] transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="px-4 py-1.5 rounded-md bg-[var(--accent-primary)] hover:opacity-90 text-white font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Phase'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
};
