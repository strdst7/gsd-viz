import path from 'node:path';
import { CollabDatabase } from './db.js';

export * from './db.js';
export * from './schema.js';
export * from './anchor-engine.js';

export function initCollabDatabase(workspaceRoot?: string, customDbPath?: string): CollabDatabase {
  if (customDbPath) {
    return new CollabDatabase(customDbPath);
  }
  const root = workspaceRoot || process.cwd();
  const dbPath = path.resolve(root, '.gsd-viz', 'collaboration.sqlite');
  return new CollabDatabase(dbPath);
}
