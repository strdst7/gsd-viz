import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import fs from 'node:fs/promises';
import path from 'node:path';
import { assertSafeWorkspacePath, PathTraversalError } from '../security/sandbox.js';
import { readFileWithRetry } from '../parser/retry.js';
import { scrubSecrets } from '../security/secret-scrubber.js';
import type { WorkspaceManager } from '../services/workspace-manager.js';

export interface ContentApiOptions {
  workspaceRoot?: string;
  workspaceManager?: WorkspaceManager;
}

export const contentApiRoutes: FastifyPluginAsync<ContentApiOptions> = async (
  fastify: FastifyInstance,
  options: ContentApiOptions
) => {
  const { workspaceRoot, workspaceManager } = options;
  const getActiveRoot = () => workspaceManager ? workspaceManager.getWorkspaceRoot() : (workspaceRoot || process.cwd());

  const handleFileContent = async (req: any, reply: any) => {
    const queryPath = (req.query as { path?: string })?.path;

    if (!queryPath || typeof queryPath !== 'string' || queryPath.trim() === '') {
      return reply.status(400).send({
        error: 'Missing required query parameter: path',
      });
    }

    const currentWorkspaceRoot = getActiveRoot();
    let safePath: string;
    try {
      safePath = assertSafeWorkspacePath(queryPath, currentWorkspaceRoot);
    } catch (err: any) {
      if (err instanceof PathTraversalError || err?.code === 'ERR_PATH_TRAVERSAL') {
        return reply.status(403).send({
          error: 'Access denied: Path outside workspace sandbox',
          message: err.message,
        });
      }
      return reply.status(403).send({
        error: 'Access denied',
        message: err?.message || String(err),
      });
    }

    try {
      let stats: any;
      try {
        stats = await fs.stat(safePath);
      } catch (statErr: any) {
        // Tolerant auto-repair for:
        // 1. Doubled suffix e.g. -PLAN-PLAN.md -> -PLAN.md
        // 2. slug-CONTEXT.md -> num-CONTEXT.md (e.g. 01-core-...-CONTEXT.md -> 01-CONTEXT.md)
        // 3. Unpadded phase folder names (e.g. .planning/phases/1-core-e2e... -> 01-core-e2e...)
        // 4. Archived milestone files: .planning/REQUIREMENTS.md -> .planning/milestones/*-REQUIREMENTS.md
        //    or .planning/ROADMAP.md -> .planning/milestones/*-ROADMAP.md
        if (statErr?.code === 'ENOENT') {
          let repairedPath: string | null = null;
          if (safePath.includes('-PLAN-PLAN.md')) {
            repairedPath = safePath.replace('-PLAN-PLAN.md', '-PLAN.md');
          } else if (safePath.endsWith('-CONTEXT.md')) {
            const dir = path.dirname(safePath);
            const folderName = path.basename(dir);
            const numMatch = folderName.match(/^0*([0-9]+)/);
            if (numMatch) {
              repairedPath = path.join(dir, `${numMatch[1].padStart(2, '0')}-CONTEXT.md`);
            }
          } else if (
            safePath.endsWith('REQUIREMENTS.md') ||
            safePath.endsWith('ROADMAP.md')
          ) {
            const milestonesDir = path.join(currentWorkspaceRoot, '.planning', 'milestones');
            try {
              const mFiles = await fs.readdir(milestonesDir);
              const targetSuffix = safePath.endsWith('REQUIREMENTS.md')
                ? 'REQUIREMENTS.md'
                : 'ROADMAP.md';
              const matched = mFiles
                .filter((f) => f.endsWith(targetSuffix))
                .sort()
                .reverse()[0];
              if (matched) {
                repairedPath = path.join(milestonesDir, matched);
              }
            } catch {
              // Ignore if milestones directory does not exist
            }
          }

          // If not found yet, check if the phase directory in the path needs 2-digit padding or prefix matching
          if (!repairedPath && safePath.includes('.planning') && safePath.includes('phases')) {
            const parts = path.normalize(safePath).split(path.sep);
            const phasesIdx = parts.lastIndexOf('phases');
            if (phasesIdx !== -1 && phasesIdx + 1 < parts.length) {
              const requestedDir = parts[phasesIdx + 1];
              const fileName = parts.slice(phasesIdx + 2).join(path.sep);
              const phasesDirPath = parts.slice(0, phasesIdx + 1).join(path.sep);
              try {
                const dirEntries = await fs.readdir(phasesDirPath);
                // Match requestedDir by unpadded/padded number or partial slug
                const reqNumMatch = requestedDir.match(/^0*([0-9]+)/);
                const reqNum = reqNumMatch ? reqNumMatch[1] : null;
                const matchDir = dirEntries.find((entry) => {
                  if (entry === requestedDir) return true;
                  if (reqNum) {
                    const entryNumMatch = entry.match(/^0*([0-9]+)/);
                    if (entryNumMatch && entryNumMatch[1] === reqNum) {
                      return true;
                    }
                  }
                  return entry.startsWith(requestedDir) || requestedDir.startsWith(entry);
                });

                if (matchDir && matchDir !== requestedDir) {
                  const repairedParts = [...parts];
                  repairedParts[phasesIdx + 1] = matchDir;
                  repairedPath = repairedParts.join(path.sep);
                }
              } catch {
                // Ignore readdir errors
              }

              // If still not found, check archived milestone phases folders (.planning/milestones/*-phases/)
              if (!repairedPath) {
                const milestonesDir = path.join(currentWorkspaceRoot, '.planning', 'milestones');
                try {
                  const mEntries = await fs.readdir(milestonesDir);
                  const archivedPhaseDirs = mEntries.filter((e) => e.endsWith('-phases'));
                  const reqNumMatch = requestedDir.match(/^0*([0-9]+)/);
                  const reqNum = reqNumMatch ? reqNumMatch[1] : null;

                  for (const archDir of archivedPhaseDirs) {
                    const archPath = path.join(milestonesDir, archDir);
                    const phaseDirs = await fs.readdir(archPath).catch(() => []);
                    const matchedPhaseDir = phaseDirs.find((pd) => {
                      if (pd === requestedDir) return true;
                      if (reqNum) {
                        const entryNumMatch = pd.match(/^0*([0-9]+)/);
                        if (entryNumMatch && entryNumMatch[1] === reqNum) {
                          return true;
                        }
                      }
                      return pd.startsWith(requestedDir) || requestedDir.startsWith(pd);
                    });

                    if (matchedPhaseDir) {
                      const candidate = path.join(archPath, matchedPhaseDir, fileName);
                      try {
                        const candidateStats = await fs.stat(candidate);
                        if (candidateStats.isFile()) {
                          repairedPath = candidate;
                          break;
                        }
                      } catch {
                        // Keep searching
                      }
                    }
                  }
                } catch {
                  // Ignore if milestones directory does not exist
                }
              }
            }
          }

          if (repairedPath) {
            try {
              stats = await fs.stat(repairedPath);
              safePath = repairedPath;
            } catch {
              throw statErr;
            }
          } else {
            throw statErr;
          }
        } else {
          throw statErr;
        }
      }
      if (!stats.isFile()) {
        return reply.status(400).send({
          error: 'Specified path is not a regular file',
          path: queryPath,
        });
      }

      const rawContent = await readFileWithRetry(safePath);
      const content = scrubSecrets(rawContent);

      // Compute relative path from workspace root for clean client presentation
      const relativePath = path.relative(currentWorkspaceRoot, safePath).split(path.sep).join('/');

      return {
        path: relativePath,
        content,
        size: stats.size,
        modifiedTime: stats.mtime.toISOString(),
      };
    } catch (err: any) {
      if (err?.code === 'ENOENT') {
        return reply.status(404).send({
          error: `File not found: ${queryPath}`,
        });
      }
      return reply.status(500).send({
        error: 'Failed to read file content',
        message: err?.message || String(err),
      });
    }
  };

  // Support both /api/content and /api/file as specified in plan and prompt
  fastify.get('/api/content', handleFileContent);
  fastify.get('/api/file', handleFileContent);
};
