import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface PhaseMutationResult {
  success: boolean;
  message: string;
  phaseNumber?: string | number;
  output?: string;
}

export class WorkbenchService {
  private workspaceRoot: string;
  private gsdToolsPath: string | null = null;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
    this.resolveGsdTools();
  }

  public setWorkspaceRoot(newRoot: string) {
    this.workspaceRoot = newRoot;
    this.resolveGsdTools();
  }

  private resolveGsdTools(): string | null {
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

  public async mutatePhase(
    action: 'add' | 'insert',
    name: string,
    position?: number
  ): Promise<PhaseMutationResult> {
    if (!name || typeof name !== 'string' || !name.trim()) {
      return { success: false, message: 'Phase name is required' };
    }

    const sanitizedName = name.trim().replace(/[;&|<>$`]/g, '');

    if (!this.gsdToolsPath) {
      this.resolveGsdTools();
    }

    if (!this.gsdToolsPath) {
      return { success: false, message: 'gsd-tools executable not found on host' };
    }

    try {
      const args: string[] = [this.gsdToolsPath, 'phase'];

      if (action === 'insert') {
        if (!position || isNaN(Number(position))) {
          return { success: false, message: 'Valid position number is required for phase insert' };
        }
        args.push('insert', String(position), sanitizedName, '--raw', '--cwd', this.workspaceRoot);
      } else {
        args.push('add', sanitizedName, '--raw', '--cwd', this.workspaceRoot);
      }

      const { stdout } = await execFileAsync(process.execPath, args, {
        timeout: 10000,
        cwd: this.workspaceRoot,
      });

      return {
        success: true,
        message: `Successfully ${action === 'insert' ? 'inserted' : 'added'} phase "${sanitizedName}"`,
        output: stdout,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err.message || `Failed to execute phase ${action}`,
        output: err.stdout || err.stderr,
      };
    }
  }
}
