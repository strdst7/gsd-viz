import fs from 'node:fs/promises';

export type FileReaderFn = (path: string) => Promise<string>;

const RETRIABLE_ERROR_CODES = new Set(['EBUSY', 'EPERM', 'EAGAIN']);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Resilient file reader with jittered exponential backoff
 * Handles Windows file locks (EBUSY, EPERM) and concurrent partial writes
 */
export async function readFileWithRetry(
  filePath: string,
  maxRetries = 3,
  customReader?: FileReaderFn
): Promise<string> {
  const readFn = customReader ?? ((p: string) => fs.readFile(p, 'utf-8'));
  let attempt = 0;

  while (true) {
    try {
      const content = await readFn(filePath);
      return content;
    } catch (err: any) {
      const code = err?.code;
      const isRetriable = code && RETRIABLE_ERROR_CODES.has(code);

      if (!isRetriable || attempt >= maxRetries) {
        throw err;
      }

      attempt++;
      // Exponential backoff base: 15ms, 45ms, 120ms with random jitter (up to 15ms)
      const baseDelay = 15 * Math.pow(3, attempt - 1);
      const jitter = Math.floor(Math.random() * 15);
      const delayMs = baseDelay + jitter;

      await sleep(delayMs);
    }
  }
}
