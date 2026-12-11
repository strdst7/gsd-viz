import fs from 'node:fs';
import path from 'node:path';

export class PathTraversalError extends Error {
  code = 'ERR_PATH_TRAVERSAL';
  constructor(message: string) {
    super(message);
    this.name = 'PathTraversalError';
  }
}

/**
 * Validates and returns the canonical path of a target inside the workspace root.
 * Throws PathTraversalError (ERR_PATH_TRAVERSAL) if target resolves or points outside workspace boundary.
 */
export function assertSafeWorkspacePath(targetPath: string, workspaceRoot: string): string {
  if (!targetPath) {
    throw new PathTraversalError('Target path cannot be empty');
  }

  // Canonicalize workspace root
  let canonicalRoot: string;
  try {
    canonicalRoot = fs.realpathSync(path.resolve(workspaceRoot));
  } catch (err: any) {
    canonicalRoot = path.resolve(workspaceRoot);
  }

  // Resolve target against root if relative
  const absoluteTarget = path.isAbsolute(targetPath)
    ? path.resolve(targetPath)
    : path.resolve(canonicalRoot, targetPath);

  // Canonicalize target (resolving symlinks)
  let canonicalTarget: string;
  try {
    canonicalTarget = fs.realpathSync(absoluteTarget);
  } catch (err: any) {
    // If target doesn't exist yet, evaluate lexical containment on resolved path
    canonicalTarget = absoluteTarget;
  }

  // Normalize path separators to POSIX for reliable prefix checking
  const normalizedRoot = canonicalRoot.split(path.sep).join('/');
  const normalizedTarget = canonicalTarget.split(path.sep).join('/');

  // On Windows, drive letter casing might vary, so normalize case-insensitively for comparison on win32
  const isWindows = process.platform === 'win32';
  const rootComp = isWindows ? normalizedRoot.toLowerCase() : normalizedRoot;
  const targetComp = isWindows ? normalizedTarget.toLowerCase() : normalizedTarget;

  const isContained =
    targetComp === rootComp ||
    targetComp.startsWith(rootComp.endsWith('/') ? rootComp : rootComp + '/');

  if (!isContained) {
    throw new PathTraversalError(
      `Access denied: Target path '${targetPath}' escapes workspace root '${workspaceRoot}'`
    );
  }

  return canonicalTarget;
}
