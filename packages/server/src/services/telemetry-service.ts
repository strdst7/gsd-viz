import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';
import {
  AgentRunSummary,
  AgentRunDetail,
  AgentTurnTelemetry,
  TelemetryChunkPayload,
  TelemetryRunCompletedPayload,
} from '@gsd-viz/shared';
import { SSEHub } from '../streaming/sse-hub.js';
import { TelemetryLogParser, telemetryLogParser } from './telemetry-log-parser.js';
import { TelemetryPricingService, telemetryPricingService } from './telemetry-pricing.js';

export interface TelemetryServiceOptions {
  workspaceRoot: string;
  sseHub?: SSEHub;
  customLogDirs?: string[];
  pricingService?: TelemetryPricingService;
  parser?: TelemetryLogParser;
  debounceMs?: number;
  includeExternalHarnesses?: boolean;
}

interface ActiveFileWatcher {
  watcher: fs.FSWatcher;
  filePath: string;
  runId: string;
  lineOffset: number;
  debounceTimer: NodeJS.Timeout | null;
  detail: AgentRunDetail;
}

const DEFAULT_DEBOUNCE_MS = 150; // Min 100ms per T-46-05

export class TelemetryService {
  private workspaceRoot: string;
  private sseHub?: SSEHub;
  private customLogDirs: string[];
  private pricing: TelemetryPricingService;
  private parser: TelemetryLogParser;
  private debounceMs: number;
  private includeExternalHarnesses: boolean;

  private runsCache: Map<string, AgentRunDetail> = new Map();
  private activeWatchers: Map<string, ActiveFileWatcher> = new Map();

  constructor(options: TelemetryServiceOptions) {
    this.workspaceRoot = path.resolve(options.workspaceRoot);
    this.sseHub = options.sseHub;
    this.customLogDirs = options.customLogDirs || [];
    this.pricing = options.pricingService || telemetryPricingService;
    this.parser = options.parser || telemetryLogParser;
    this.debounceMs = Math.max(100, options.debounceMs ?? DEFAULT_DEBOUNCE_MS);
    this.includeExternalHarnesses = options.includeExternalHarnesses ?? true;
  }

  /**
   * Resolve Candidate log directories across Antigravity, Claude, OpenCode, and local workspace (D-02)
   */
  public getCandidateLogDirs(): string[] {
    const dirs: string[] = [];

    // 1. Workspace planning logs and runs
    dirs.push(path.join(this.workspaceRoot, '.planning', 'logs'));
    dirs.push(path.join(this.workspaceRoot, '.planning', 'runs'));

    // 2. Custom log dirs passed in options
    for (const d of this.customLogDirs) {
      dirs.push(path.resolve(d));
    }

    // 3. Antigravity transcripts under home directory: ~/.gemini/antigravity/brain/*/
    if (this.includeExternalHarnesses) {
      const homeDir = os.homedir();
      const antigravityBrainDir = path.join(homeDir, '.gemini', 'antigravity', 'brain');
      if (fs.existsSync(antigravityBrainDir)) {
        try {
          const subdirs = fs.readdirSync(antigravityBrainDir);
          for (const sub of subdirs) {
            const sysLogs = path.join(antigravityBrainDir, sub, '.system_generated', 'logs');
            if (fs.existsSync(sysLogs)) {
              dirs.push(sysLogs);
            }
            const altLogs = path.join(antigravityBrainDir, sub, 'logs');
            if (fs.existsSync(altLogs)) {
              dirs.push(altLogs);
            }
          }
        } catch {
          // ignore permission or read errors
        }
      }

      // 4. Claude Code execution transcripts: ~/.claude/logs or ~/.claude/projects/
      const claudeLogs = path.join(homeDir, '.claude', 'logs');
      if (fs.existsSync(claudeLogs)) {
        dirs.push(claudeLogs);
      }
    }

    // Filter to existing directories and eliminate duplicates
    const uniqueExisting = Array.from(new Set(dirs)).filter((d) => {
      try {
        return fs.existsSync(d) && fs.statSync(d).isDirectory();
      } catch {
        return false;
      }
    });

    return uniqueExisting;
  }

  /**
   * Scans log directories for JSONL / log files and parses them into summaries
   */
  public async discoverRuns(): Promise<AgentRunSummary[]> {
    const candidateDirs = this.getCandidateLogDirs();
    const logFiles: string[] = [];

    for (const dir of candidateDirs) {
      try {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isFile()) {
            const ext = path.extname(entry.name).toLowerCase();
            if (ext === '.jsonl' || ext === '.log' || ext === '.json' || entry.name.includes('transcript')) {
              logFiles.push(path.join(dir, entry.name));
            }
          }
        }
      } catch {
        // directory might have been deleted or permission denied
      }
    }

    // Parse newly discovered or changed files
    for (const file of logFiles) {
      const runId = path.basename(file, path.extname(file));
      try {
        // If already cached and file not modified since cache, reuse
        const detail = await this.parser.parseLogStream(file, {
          pricingService: this.pricing,
        });
        this.runsCache.set(runId, detail);
      } catch {
        // Skip unparseable files
      }
    }

    const summaries: AgentRunSummary[] = Array.from(this.runsCache.values()).map((detail) => {
      const { turns, ...summary } = detail;
      return summary;
    });

    // Sort by startedAt descending
    return summaries.sort((a, b) => {
      const timeA = Date.parse(a.startedAt) || 0;
      const timeB = Date.parse(b.startedAt) || 0;
      return timeB - timeA;
    });
  }

  /**
   * Retrieve run detail by ID (from cache or re-parsing)
   */
  public async getRunDetail(runId: string): Promise<AgentRunDetail | null> {
    if (this.runsCache.has(runId)) {
      return this.runsCache.get(runId)!;
    }

    // If not in cache, discover runs first
    await this.discoverRuns();
    return this.runsCache.get(runId) || null;
  }

  /**
   * Watch active log file via fs.watch with line-offset tracking & debounce (D-02, D-03, T-46-05)
   */
  public async watchRun(filePath: string, runId: string): Promise<void> {
    const resolvedPath = path.resolve(filePath);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Cannot watch non-existent log file: ${resolvedPath}`);
    }

    // Stop existing watcher if already watching this runId
    if (this.activeWatchers.has(runId)) {
      this.unwatchRun(runId);
    }

    // Initial parse to establish baseline turn count & line offset
    const initialDetail = await this.parser.parseLogStream(resolvedPath, {
      pricingService: this.pricing,
    });
    this.runsCache.set(runId, initialDetail);

    // Count initial lines to set lineOffset
    let lineOffset = 0;
    const fileStream = fs.createReadStream(resolvedPath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });
    for await (const _ of rl) {
      lineOffset++;
    }
    rl.close();
    fileStream.destroy();

    const activeWatcher: ActiveFileWatcher = {
      watcher: fs.watch(resolvedPath, () => {
        this.handleFileChangeDebounced(runId);
      }),
      filePath: resolvedPath,
      runId,
      lineOffset,
      debounceTimer: null,
      detail: initialDetail,
    };

    this.activeWatchers.set(runId, activeWatcher);
  }

  /**
   * Debounced handler for file change events (T-46-05)
   */
  private handleFileChangeDebounced(runId: string): void {
    const watcher = this.activeWatchers.get(runId);
    if (!watcher) return;

    if (watcher.debounceTimer) {
      clearTimeout(watcher.debounceTimer);
    }

    watcher.debounceTimer = setTimeout(async () => {
      try {
        await this.processNewLogLines(runId);
      } catch (err) {
        // error handling during incremental read
      }
    }, this.debounceMs);
  }

  /**
   * Reads only new lines appended to file, updates detail, and broadcasts SSE events
   */
  public async processNewLogLines(runId: string): Promise<void> {
    const watcher = this.activeWatchers.get(runId);
    if (!watcher) return;

    if (!fs.existsSync(watcher.filePath)) {
      return;
    }

    // Re-read file stream to extract new lines past lineOffset
    const fileStream = fs.createReadStream(watcher.filePath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

    let currentLine = 0;
    const newLines: string[] = [];

    for await (const line of rl) {
      currentLine++;
      if (currentLine > watcher.lineOffset) {
        if (line && line.trim().length > 0) {
          newLines.push(line);
        }
      }
    }
    rl.close();
    fileStream.destroy();

    if (newLines.length === 0) {
      return;
    }

    watcher.lineOffset = currentLine;

    // Reparse the whole file to maintain accurate totals and turns
    const updatedDetail = await this.parser.parseLogStream(watcher.filePath, {
      pricingService: this.pricing,
    });

    const previousTurnCount = watcher.detail.turns.length;
    const newTurns = updatedDetail.turns.slice(previousTurnCount);

    watcher.detail = updatedDetail;
    this.runsCache.set(runId, updatedDetail);

    // Broadcast TELEMETRY_CHUNK_RECEIVED for newly arrived turns (D-02, D-03)
    if (this.sseHub && newTurns.length > 0) {
      for (let i = 0; i < newTurns.length; i++) {
        const turn = newTurns[i];
        const isLastChunk = i === newTurns.length - 1 && !updatedDetail.isStreaming;

        const payload: TelemetryChunkPayload = {
          runId,
          turn,
          isComplete: isLastChunk,
        };
        this.sseHub.broadcast('TELEMETRY_CHUNK_RECEIVED', payload);
      }
    }

    // If run settled or finished, broadcast TELEMETRY_RUN_COMPLETED
    if (!updatedDetail.isStreaming && this.sseHub) {
      const { turns, ...summary } = updatedDetail;
      const completedPayload: TelemetryRunCompletedPayload = {
        runId,
        summary,
      };
      this.sseHub.broadcast('TELEMETRY_RUN_COMPLETED', completedPayload);
    }
  }

  /**
   * Stop watching a specific run
   */
  public unwatchRun(runId: string): void {
    const watcher = this.activeWatchers.get(runId);
    if (watcher) {
      if (watcher.debounceTimer) {
        clearTimeout(watcher.debounceTimer);
        watcher.debounceTimer = null;
      }
      try {
        watcher.watcher.close();
      } catch {
        // ignore close error
      }
      this.activeWatchers.delete(runId);
    }
  }

  /**
   * Clean up all active watchers and caches
   */
  public close(): void {
    for (const [runId] of this.activeWatchers) {
      this.unwatchRun(runId);
    }
    this.activeWatchers.clear();
    this.runsCache.clear();
  }
}
