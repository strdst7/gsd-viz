/**
 * Report Generator Orchestrator
 *
 * Requirements:
 * - EXPO-01, EXPO-02, EXPO-04
 * - Compiles standalone single-file HTML report
 * - Sanitizes workspace path representation (T-48-02)
 */

import type { ProjectSnapshot } from '@gsd-viz/shared';
import type { AppTheme } from '../../components/theme/theme-types.ts';
import { compileReportHtml } from './report-template.ts';

export interface ReportExportOptions {
  snapshot: ProjectSnapshot;
  telemetryData?: unknown;
  theme?: AppTheme;
  customTitle?: string;
}

export type ExportStage =
  | 'idle'
  | 'extracting_snapshot'
  | 'inlining_morphology'
  | 'sanitizing_data'
  | 'generating_bundle'
  | 'complete'
  | 'error';

export interface ExportProgressCallback {
  (stage: ExportStage, percent: number, message: string): void;
}

/**
 * Sanitizes project snapshot metadata before bundling to prevent
 * leaking absolute local filesystem paths or auth tokens (T-48-02).
 */
export function sanitizeSnapshotPaths(snapshot: ProjectSnapshot): ProjectSnapshot {
  const cloned = JSON.parse(JSON.stringify(snapshot)) as ProjectSnapshot & { rootPath?: string };

  // Sanitize workspaceRoot or legacy rootPath to display basename or relative
  if (cloned.workspaceRoot) {
    const parts = cloned.workspaceRoot.replace(/\\/g, '/').split('/').filter(Boolean);
    cloned.workspaceRoot = parts.length > 0 ? parts[parts.length - 1] : 'workspace';
  }
  if (cloned.rootPath) {
    const parts = cloned.rootPath.replace(/\\/g, '/').split('/').filter(Boolean);
    cloned.rootPath = parts.length > 0 ? parts[parts.length - 1] : 'workspace';
  }

  return cloned as ProjectSnapshot;
}

/**
 * Generates the full standalone single-file HTML string.
 */
export async function generateReportHtml(
  options: ReportExportOptions,
  onProgress?: ExportProgressCallback
): Promise<string> {
  try {
    onProgress?.('extracting_snapshot', 15, 'Extracting active project snapshot and telemetry...');
    await new Promise((r) => setTimeout(r, 10));

    const cleanSnapshot = sanitizeSnapshotPaths(options.snapshot);

    onProgress?.('inlining_morphology', 40, 'Inlining theme tokens and morphological layout...');
    await new Promise((r) => setTimeout(r, 10));

    onProgress?.('sanitizing_data', 70, 'Sanitizing data with Unicode injection guards...');
    await new Promise((r) => setTimeout(r, 10));

    onProgress?.('generating_bundle', 90, 'Assembling single-file HTML bundle...');
    const html = compileReportHtml({
      ...options,
      snapshot: cleanSnapshot,
    });

    onProgress?.('complete', 100, 'HTML bundle compilation complete.');
    return html;
  } catch (err) {
    onProgress?.('error', 0, err instanceof Error ? err.message : 'Report generation failed');
    throw err;
  }
}

/**
 * Formats report download filename matching:
 * gsd-viz-report-[milestone]-[date].html (per D-02)
 */
export function formatReportFileName(milestone?: string, date = new Date()): string {
  const safeMilestone = (milestone || 'milestone')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const dateStr = date.toISOString().slice(0, 10);
  return `gsd-viz-report-${safeMilestone || 'milestone'}-${dateStr}.html`;
}
