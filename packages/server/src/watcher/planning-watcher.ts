import path from 'node:path';
import fs from 'node:fs/promises';
import { watch, type FSWatcher } from 'chokidar';
import { assertSafeWorkspacePath } from '../security/sandbox.js';
import { readFileWithRetry } from '../parser/retry.js';
import { DebounceQueue } from './debounce-queue.js';
import { StateRatchet } from './state-ratchet.js';
import type { SSEHub } from '../streaming/sse-hub.js';
import type { PlanningParserEngine } from '../parser/engine.js';

export interface PlanningWatcherOptions {
  workspaceRoot: string;
  sseHub: SSEHub;
  parserEngine?: PlanningParserEngine;
  windowMs?: number;
  maxWaitMs?: number;
}

export interface WatcherItem {
  filePath: string;
  action: 'add' | 'change' | 'unlink';
}

/**
 * PlanningWatcher integrates chokidar v4 with DebounceQueue and StateRatchet
 * to monitor `.planning/` directory changes and broadcast differential SSE events.
 */
export class PlanningWatcher {
  private workspaceRoot: string;
  private planningDir: string;
  private sseHub: SSEHub;
  private ratchet: StateRatchet;
  private queue: DebounceQueue<WatcherItem>;
  private watcher: FSWatcher | null = null;
  private isClosed = false;

  constructor(options: PlanningWatcherOptions) {
    this.workspaceRoot = assertSafeWorkspacePath(options.workspaceRoot, options.workspaceRoot);
    this.planningDir = path.join(this.workspaceRoot, '.planning');
    this.sseHub = options.sseHub;
    this.ratchet = new StateRatchet();

    // Configure sliding window debounce queue
    this.queue = new DebounceQueue<WatcherItem>({
      windowMs: options.windowMs ?? 75,
      maxWaitMs: options.maxWaitMs ?? 250,
      onFlush: async (items) => {
        await this.handleFlushedItems(items);
      },
    });
  }

  /**
   * Initializes chokidar v4 filesystem watcher on `.planning/`
   */
  public async start(): Promise<void> {
    if (this.watcher || this.isClosed) return;

    // Ensure planningDir exists before watching (or graceful fallback)
    try {
      await fs.mkdir(this.planningDir, { recursive: true });
    } catch (_err) {
      // directory creation attempt
    }

    const watchGlob = path.join(this.planningDir, '**/*').replace(/\\/g, '/');

    const usePolling = process.env.CHOKIDAR_USEPOLLING === 'true' || process.env.CHOKIDAR_USEPOLLING === '1';
    const intervalEnv = process.env.CHOKIDAR_INTERVAL ? parseInt(process.env.CHOKIDAR_INTERVAL, 10) : undefined;
    const interval = Number.isFinite(intervalEnv) ? intervalEnv : 1000;

    this.watcher = watch(watchGlob, {
      ignored: [
        '**/node_modules/**',
        '**/.git/**',
        '**/*.swp',
        '**/*~',
        '**/.*',
      ],
      ignoreInitial: true,
      awaitWriteFinish: false,
      persistent: true,
      usePolling,
      interval,
    });

    this.watcher.on('add', (filePath: string) => {
      this.onFileSystemEvent(filePath, 'add');
    });

    this.watcher.on('change', (filePath: string) => {
      this.onFileSystemEvent(filePath, 'change');
    });

    this.watcher.on('unlink', (filePath: string) => {
      this.onFileSystemEvent(filePath, 'unlink');
    });
  }

  /**
   * Re-scans the `.planning/` directory and queues all detected planning files
   * to guarantee synchronization even if filesystem events are delayed or missed.
   */
  public async triggerRefresh(): Promise<void> {
    if (this.isClosed) return;

    const scanDirectory = async (dirPath: string): Promise<string[]> => {
      let results: string[] = [];
      try {
        const entries = await fs.readdir(dirPath, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(dirPath, entry.name);
          if (entry.isDirectory()) {
            if (['node_modules', '.git'].includes(entry.name)) continue;
            results = results.concat(await scanDirectory(fullPath));
          } else if (entry.isFile()) {
            const ext = path.extname(entry.name).toLowerCase();
            if (['.md', '.yaml', '.yml', '.json'].includes(ext)) {
              results.push(fullPath);
            }
          }
        }
      } catch (_err) {
        // Directory may not exist yet or was deleted
      }
      return results;
    };

    const files = await scanDirectory(this.planningDir);
    for (const filePath of files) {
      this.onFileSystemEvent(filePath, 'change');
    }
    await this.flush();
  }

  private onFileSystemEvent(rawPath: string, action: 'add' | 'change' | 'unlink'): void {
    if (this.isClosed) return;

    // Check file extension (.md, .yaml, .yml, .json)
    const ext = path.extname(rawPath).toLowerCase();
    if (!['.md', '.yaml', '.yml', '.json'].includes(ext)) {
      return;
    }

    try {
      const safePath = assertSafeWorkspacePath(rawPath, this.workspaceRoot);
      this.queue.push(safePath, {
        filePath: safePath,
        action,
      });
    } catch (_err) {
      // Ignore files outside workspace root
    }
  }

  /**
   * Processes aggregated items flushed from DebounceQueue
   */
  private async handleFlushedItems(items: Map<string, WatcherItem>): Promise<void> {
    for (const item of items.values()) {
      if (this.isClosed) break;

      if (item.action === 'unlink') {
        const delta = this.ratchet.processFileUnlink(item.filePath);
        this.sseHub.broadcast(delta.type, delta.payload);
        continue;
      }

      try {
        const content = await readFileWithRetry(item.filePath, 3);
        const delta = this.ratchet.processFileChange(item.filePath, content);
        if (delta) {
          this.sseHub.broadcast(delta.type, delta.payload);
        }
      } catch (_err) {
        // Handle race conditions where file was transiently deleted
      }
    }
  }

  /**
   * Forces immediate flush of pending debounced items.
   */
  public async flush(): Promise<void> {
    await this.queue.flush();
  }

  /**
   * Closes the filesystem watcher and cleans up debounce queue.
   */
  public async close(): Promise<void> {
    this.isClosed = true;
    this.queue.dispose();
    if (this.watcher) {
      await this.watcher.close();
      this.watcher = null;
    }
  }

  public getRatchet(): StateRatchet {
    return this.ratchet;
  }
}
