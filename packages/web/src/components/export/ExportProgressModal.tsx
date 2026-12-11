import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  CheckCircle2,
  AlertCircle,
  FileCode,
  Layers,
  ShieldCheck,
  Palette,
  Loader2,
} from 'lucide-react';
import { ChamferCard } from '../ui/morph/index.ts';
import { playTelemetrySound } from '../wipeout/telemetry-sound.ts';
import {
  generateReportHtml,
  formatReportFileName,
  type ExportStage,
} from '../../lib/export/report-generator.ts';
import { useProjectStore } from '../../store/project-store.ts';
import { useTelemetryStore } from '../../store/telemetry-store.ts';

export interface ExportProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  customTitle?: string;
}

interface StageStep {
  id: ExportStage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STAGES: StageStep[] = [
  { id: 'extracting_snapshot', label: 'Extracting Snapshot & Telemetry', icon: Layers },
  { id: 'inlining_morphology', label: 'Inlining Theme Tokens & Morphology', icon: Palette },
  { id: 'sanitizing_data', label: 'Unicode Sanitization & Injection Guard', icon: ShieldCheck },
  { id: 'generating_bundle', label: 'Compiling Single-File HTML Bundle', icon: FileCode },
];

export const ExportProgressModal: React.FC<ExportProgressModalProps> = ({
  isOpen,
  onClose,
  customTitle,
}) => {
  const [currentStage, setCurrentStage] = useState<ExportStage>('idle');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('Preparing standalone report exporter...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloadFilename, setDownloadFilename] = useState<string>('');

  const projectSnapshot = useProjectStore((s) => s.projectSnapshot);
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const runs = useTelemetryStore((s) => s.runs);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStage('idle');
      setProgressPercent(0);
      setErrorMessage(null);
      setDownloadFilename('');
      return;
    }

    if (!projectSnapshot) {
      setErrorMessage('No active project snapshot available for export.');
      setCurrentStage('error');
      return;
    }

    let isCancelled = false;

    async function runExport() {
      try {
        setErrorMessage(null);
        setCurrentStage('extracting_snapshot');
        setProgressPercent(10);
        setStatusMessage('Extracting active project snapshot and telemetry...');

        if (!projectSnapshot) return;
        const currentSnapshot = projectSnapshot;

        const milestoneName =
          currentSnapshot.state?.milestone ||
          currentSnapshot.state?.milestone_name ||
          (currentSnapshot.milestones && currentSnapshot.milestones[0]?.name) ||
          'milestone';

        const filename = formatReportFileName(milestoneName);
        setDownloadFilename(filename);

        const html = await generateReportHtml(
          {
            snapshot: currentSnapshot,
            telemetryData: runs,
            theme: activeTheme,
            customTitle,
          },
          (stage, percent, msg) => {
            if (!isCancelled) {
              setCurrentStage(stage);
              setProgressPercent(percent);
              setStatusMessage(msg);
            }
          }
        );

        if (isCancelled) return;

        // Create Blob and trigger direct browser download (EXPO-01, D-02)
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const objectUrl = URL.createObjectURL(blob);

        if (typeof document !== 'undefined') {
          const downloadAnchor = document.createElement('a');
          downloadAnchor.href = objectUrl;
          downloadAnchor.download = filename;
          document.body.appendChild(downloadAnchor);
          downloadAnchor.click();
          document.body.removeChild(downloadAnchor);
          setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        }

        try {
          playTelemetrySound('victory');
        } catch {
          // ignore sound playback in headless environments
        }

        setCurrentStage('complete');
        setProgressPercent(100);
        setStatusMessage('Standalone report compiled and downloaded successfully!');
      } catch (err) {
        if (!isCancelled) {
          setCurrentStage('error');
          setErrorMessage(err instanceof Error ? err.message : 'Export failed');
          try {
            playTelemetrySound('error');
          } catch {
            // ignore
          }
        }
      }
    }

    runExport();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, projectSnapshot, activeTheme, customTitle, runs]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none"
    >
      <div className="relative w-full max-w-lg flex flex-col text-[var(--text-primary)] shadow-2xl">
        {/* Decoupled Background Visual Shell (prevents clip-path from clipping popovers/menus) */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <ChamferCard
            cutSize={12}
            corner="bottom-right"
            className="w-full h-full border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          />
        </div>

        {/* Foreground Content Container */}
        <div className="relative z-10 flex flex-col flex-1 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)]">
                <Download className="h-5 w-5" />
              </div>
              <div>
                <h2 id="export-modal-title" className="text-base font-bold tracking-tight">
                  Export Standalone HTML Report
                </h2>
                <p className="text-xs text-[var(--text-muted)] font-mono">
                  Offline zero-dependency artifact (EXPO-01, EXPO-02)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 space-y-5">
            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-[var(--text-secondary)]">{statusMessage}</span>
                <span className="text-[var(--accent-primary)] font-bold">{progressPercent}%</span>
              </div>
              <div className="h-2 w-full bg-[var(--bg-muted)] rounded overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Stage Steps Checklist */}
            <div className="space-y-2 border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 rounded-lg p-3">
              {STAGES.map((s, idx) => {
                const Icon = s.icon;
                const isPassed =
                  currentStage === 'complete' ||
                  (currentStage !== 'error' &&
                    STAGES.findIndex((st) => st.id === currentStage) > idx);
                const isCurrent = currentStage === s.id;

                return (
                  <div
                    key={s.id}
                    className={`flex items-center space-x-3 text-xs p-1.5 rounded transition-colors ${
                      isCurrent
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                        : isPassed
                        ? 'text-[var(--text-muted)]'
                        : 'text-[var(--text-muted)]/50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{s.label}</span>
                    {isPassed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : isCurrent ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)] shrink-0" />
                    ) : (
                      <div className="h-4 w-4 rounded-full border border-dashed border-[var(--border-subtle)] shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Error or Success notification */}
            {errorMessage ? (
              <div className="flex items-start space-x-2 p-3 text-xs rounded bg-red-950/40 border border-red-800 text-red-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
                <div>
                  <div className="font-semibold">Export Failed</div>
                  <div className="text-red-300/80">{errorMessage}</div>
                </div>
              </div>
            ) : currentStage === 'complete' ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-2 p-3 text-xs rounded bg-emerald-950/40 border border-emerald-800 text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <span className="font-semibold">Ready for offline viewing.</span> Check your downloads for{' '}
                    <code className="font-mono text-emerald-300 font-bold">{downloadFilename}</code>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded text-xs font-semibold border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              {currentStage === 'complete' ? 'Done' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
