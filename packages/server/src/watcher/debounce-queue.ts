export interface DebounceQueueOptions<T> {
  windowMs?: number;
  maxWaitMs?: number;
  onFlush?: (items: Map<string, T>) => Promise<void> | void;
}

interface QueuedEntry<T> {
  item: T;
  firstQueuedAt: number;
  timer: NodeJS.Timeout;
  maxTimer: NodeJS.Timeout | null;
}

export class DebounceQueue<T> {
  private readonly windowMs: number;
  private readonly maxWaitMs: number;
  private readonly onFlush?: (items: Map<string, T>) => Promise<void> | void;
  private queue: Map<string, QueuedEntry<T>> = new Map();
  private isFlushing = false;

  constructor(options: DebounceQueueOptions<T> = {}) {
    this.windowMs = options.windowMs ?? 75;
    this.maxWaitMs = options.maxWaitMs ?? 250;
    this.onFlush = options.onFlush;
  }

  /**
   * Pushes an item into the debounce queue.
   * Resets the sliding window timer (windowMs), while enforcing
   * that the item is flushed within maxWaitMs from its initial push.
   */
  public push(key: string, item: T): void {
    const existing = this.queue.get(key);
    const now = Date.now();

    if (existing) {
      clearTimeout(existing.timer);

      // Reset sliding window timer
      existing.timer = setTimeout(() => {
        this.flushKey(key);
      }, this.windowMs);
      existing.timer.unref();

      // Keep latest item
      existing.item = item;
    } else {
      const entry: QueuedEntry<T> = {
        item,
        firstQueuedAt: now,
        timer: setTimeout(() => {
          this.flushKey(key);
        }, this.windowMs),
        maxTimer: setTimeout(() => {
          this.flushKey(key);
        }, this.maxWaitMs),
      };

      entry.timer.unref();
      entry.maxTimer?.unref();
      this.queue.set(key, entry);
    }
  }

  /**
   * Flushes a specific key from the queue.
   */
  private async flushKey(key: string): Promise<void> {
    const entry = this.queue.get(key);
    if (!entry) return;

    clearTimeout(entry.timer);
    if (entry.maxTimer) clearTimeout(entry.maxTimer);
    this.queue.delete(key);

    if (this.onFlush) {
      const singleMap = new Map<string, T>([[key, entry.item]]);
      await this.onFlush(singleMap);
    }
  }

  /**
   * Flushes all pending items immediately.
   */
  public async flush(): Promise<void> {
    if (this.queue.size === 0 || this.isFlushing) {
      return;
    }

    this.isFlushing = true;
    const itemsToFlush = new Map<string, T>();

    for (const [key, entry] of this.queue.entries()) {
      clearTimeout(entry.timer);
      if (entry.maxTimer) clearTimeout(entry.maxTimer);
      itemsToFlush.set(key, entry.item);
    }
    this.queue.clear();

    try {
      if (this.onFlush) {
        await this.onFlush(itemsToFlush);
      }
    } finally {
      this.isFlushing = false;
    }
  }

  /**
   * Returns current count of pending queued keys.
   */
  public get size(): number {
    return this.queue.size;
  }

  /**
   * Clears all timers and resets the queue without calling onFlush.
   */
  public dispose(): void {
    for (const entry of this.queue.values()) {
      clearTimeout(entry.timer);
      if (entry.maxTimer) clearTimeout(entry.maxTimer);
    }
    this.queue.clear();
  }
}
