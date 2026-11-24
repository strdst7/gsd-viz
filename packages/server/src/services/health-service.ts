import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface DiagnosticIssue {
  id: string;
  category: 'schema' | 'codebase' | 'context' | 'orphan' | 'requirements';
  severity: 'critical' | 'warning' | 'info';
  message: string;
  file?: string;
  details?: Record<string, any>;
  remediable: boolean;
  remediationAction?: string;
}

export interface HealthReport {
  score: number; // 0 - 100
  status: 'healthy' | 'degraded' | 'critical';
  timestamp: string;
  durationMs: number;
  summary: {
    totalIssues: number;
    criticalCount: number;
    warningCount: number;
    infoCount: number;
  };
  issues: DiagnosticIssue[];
  metrics: {
    schemaValid: boolean;
    codebaseDriftDetected: boolean;
    orphanCount: number;
    unmappedRequirementsCount: number;
  };
}

export class HealthService {
  private workspaceRoot: string;
  private gsdToolsPath: string | null = null;
  private cachedReport: HealthReport | null = null;
  private cacheExpiresAt: number = 0;
  private readonly CACHE_TTL_MS = 5000;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
    this.resolveGsdTools();
  }

  public setWorkspaceRoot(newRoot: string) {
    this.workspaceRoot = newRoot;
    this.cachedReport = null;
    this.cacheExpiresAt = 0;
    this.resolveGsdTools();
  }

  private resolveGsdTools(): string | null {
    // Check project local gsd-core/bin/gsd-tools.cjs
    const candidatePaths = [
      path.join(this.workspaceRoot, 'gsd-core/bin/gsd-tools.cjs'),
      path.join(this.workspaceRoot, '.agents/gsd-core/bin/gsd-tools.cjs'),
      path.join(process.env.USERPROFILE || process.env.HOME || '', '.gemini/antigravity/gsd-core/bin/gsd-tools.cjs'),
      path.join(process.env.USERPROFILE || process.env.HOME || '', '.config/opencode/gsd-core/bin/gsd-tools.cjs'),
    ];

    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        this.gsdToolsPath = p;
        return p;
      }
    }
    return null;
  }

  public async getDiagnostics(forceRefresh: boolean = false): Promise<HealthReport> {
    const now = Date.now();
    if (!forceRefresh && this.cachedReport && now < this.cacheExpiresAt) {
      return this.cachedReport;
    }

    const start = performance.now();
    const issues: DiagnosticIssue[] = [];
    const planningDir = path.join(this.workspaceRoot, '.planning');

    if (!fs.existsSync(planningDir)) {
      const emptyReport: HealthReport = {
        score: 0,
        status: 'critical',
        timestamp: new Date().toISOString(),
        durationMs: Math.round(performance.now() - start),
        summary: { totalIssues: 1, criticalCount: 1, warningCount: 0, infoCount: 0 },
        issues: [
          {
            id: 'missing-planning-dir',
            category: 'schema',
            severity: 'critical',
            message: 'No .planning/ directory found in the active workspace root',
            remediable: false,
          },
        ],
        metrics: {
          schemaValid: false,
          codebaseDriftDetected: false,
          orphanCount: 0,
          unmappedRequirementsCount: 0,
        },
      };
      this.cachedReport = emptyReport;
      this.cacheExpiresAt = now + this.CACHE_TTL_MS;
      return emptyReport;
    }

    // 1. Audit core required files
    const requiredFiles = ['PROJECT.md', 'ROADMAP.md', 'STATE.md'];
    for (const file of requiredFiles) {
      const fullPath = path.join(planningDir, file);
      if (!fs.existsSync(fullPath)) {
        issues.push({
          id: `missing-${file.toLowerCase()}`,
          category: 'schema',
          severity: 'critical',
          message: `Missing core GSD planning file: .planning/${file}`,
          file: `.planning/${file}`,
          remediable: file === 'STATE.md',
          remediationAction: file === 'STATE.md' ? 'state-snapshot' : undefined,
        });
      }
    }

    // 2. Orphan and state integrity checks
    let orphanCount = 0;
    const phasesDir = path.join(planningDir, 'phases');
    if (fs.existsSync(phasesDir)) {
      const phaseEntries = fs.readdirSync(phasesDir, { withFileTypes: true });
      for (const entry of phaseEntries) {
        if (entry.isDirectory()) {
          const phaseDirPath = path.join(phasesDir, entry.name);
          const phaseFiles = fs.readdirSync(phaseDirPath);
          const hasPlan = phaseFiles.some((f) => f.endsWith('-PLAN.md'));
          const hasContext = phaseFiles.some((f) => f.endsWith('-CONTEXT.md'));
          if (!hasPlan && !hasContext) {
            orphanCount++;
            issues.push({
              id: `empty-phase-dir-${entry.name}`,
              category: 'orphan',
              severity: 'warning',
              message: `Empty or unindexed phase directory without PLAN or CONTEXT: ${entry.name}`,
              file: `.planning/phases/${entry.name}`,
              remediable: true,
              remediationAction: 'clean-empty-phase-dir',
            });
          }
        }
      }
    }

    // 3. gsd-tools execution checks (if tool exists)
    let codebaseDrift = false;
    let unmappedReqs = 0;

    if (this.gsdToolsPath) {
      try {
        // Run verify-codebase-drift
        const { stdout: codebaseOut } = await execFileAsync(
          process.execPath,
          [this.gsdToolsPath, 'check', 'verify-codebase-drift', '--raw', '--cwd', this.workspaceRoot],
          { timeout: 5000 }
        ).catch((err) => ({ stdout: err.stdout || '' }));

        if (codebaseOut && codebaseOut.includes('drift')) {
          codebaseDrift = true;
          issues.push({
            id: 'codebase-drift-detected',
            category: 'codebase',
            severity: 'warning',
            message: 'Codebase changes detected that may conflict with active phase assumptions',
            remediable: false,
          });
        }
      } catch {
        // Non-blocking
      }

      try {
        // Run gap-analysis
        const { stdout: gapOut } = await execFileAsync(
          process.execPath,
          [this.gsdToolsPath, 'gap-analysis', '--raw', '--cwd', this.workspaceRoot],
          { timeout: 5000 }
        ).catch((err) => ({ stdout: err.stdout || '' }));

        if (gapOut) {
          try {
            const parsed = JSON.parse(gapOut);
            if (parsed.unmapped_requirements && parsed.unmapped_requirements.length > 0) {
              unmappedReqs = parsed.unmapped_requirements.length;
              issues.push({
                id: 'unmapped-requirements-gap',
                category: 'requirements',
                severity: 'info',
                message: `${unmappedReqs} requirements are not yet mapped to upcoming roadmap phases`,
                details: { unmapped: parsed.unmapped_requirements },
                remediable: false,
              });
            }
          } catch {
            // Raw text or empty
          }
        }
      } catch {
        // Non-blocking
      }
    }

    // Calculate health score: start at 100
    // Each critical: -25
    // Each warning: -10
    // Each info: -2
    const criticalCount = issues.filter((i) => i.severity === 'critical').length;
    const warningCount = issues.filter((i) => i.severity === 'warning').length;
    const infoCount = issues.filter((i) => i.severity === 'info').length;

    let score = 100 - criticalCount * 25 - warningCount * 10 - infoCount * 2;
    if (score < 0) score = 0;

    const status: HealthReport['status'] =
      score >= 85 ? 'healthy' : score >= 60 ? 'degraded' : 'critical';

    const durationMs = Math.round(performance.now() - start);

    const report: HealthReport = {
      score,
      status,
      timestamp: new Date().toISOString(),
      durationMs,
      summary: {
        totalIssues: issues.length,
        criticalCount,
        warningCount,
        infoCount,
      },
      issues,
      metrics: {
        schemaValid: criticalCount === 0,
        codebaseDriftDetected: codebaseDrift,
        orphanCount,
        unmappedRequirementsCount: unmappedReqs,
      },
    };

    this.cachedReport = report;
    this.cacheExpiresAt = now + this.CACHE_TTL_MS;
    return report;
  }

  public async remediate(action: string, target?: string): Promise<{ success: boolean; message: string }> {
    if (!this.gsdToolsPath) {
      this.resolveGsdTools();
    }

    switch (action) {
      case 'state-snapshot': {
        if (!this.gsdToolsPath) {
          return { success: false, message: 'gsd-tools not found to run state-snapshot' };
        }
        await execFileAsync(
          process.execPath,
          [this.gsdToolsPath, 'state-snapshot', '--cwd', this.workspaceRoot],
          { timeout: 5000 }
        );
        this.cachedReport = null;
        return { success: true, message: 'Successfully generated state snapshot' };
      }

      case 'clean-empty-phase-dir': {
        if (!target) {
          return { success: false, message: 'Missing target directory for clean-empty-phase-dir' };
        }
        const fullTarget = path.resolve(this.workspaceRoot, target);
        // Security sanity check: must be inside .planning/phases
        const phasesDir = path.resolve(this.workspaceRoot, '.planning/phases');
        if (!fullTarget.startsWith(phasesDir) || fullTarget === phasesDir) {
          return { success: false, message: 'Invalid target path for phase cleanup' };
        }
        if (fs.existsSync(fullTarget)) {
          const files = fs.readdirSync(fullTarget);
          if (files.length === 0) {
            fs.rmdirSync(fullTarget);
            this.cachedReport = null;
            return { success: true, message: `Removed empty phase directory: ${target}` };
          }
          return { success: false, message: 'Target directory is not empty' };
        }
        return { success: false, message: 'Target directory does not exist' };
      }

      default:
        return { success: false, message: `Unknown or unsupported remediation action: ${action}` };
    }
  }
}
