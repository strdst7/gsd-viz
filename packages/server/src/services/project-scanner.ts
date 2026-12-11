import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import type { DiscoveredProject, ProjectScanResult } from '@gsd-viz/shared';

// Ignore list for heavy directories during recursive traversal
export const IGNORED_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  '.cache',
  'dist',
  'build',
  '.turbo',
  '.next',
  '.nuxt',
  'coverage',
  '.vscode',
  '.idea',
  'target',
  'vendor',
  '.gsd-viz',
]);

/**
 * Fast metadata extractor for GSD project workspaces.
 * Reads PROJECT.md and STATE.md using lightweight regex/linear parsing without AST overhead.
 */
export async function extractProjectSummary(workspacePath: string): Promise<DiscoveredProject> {
  const canonicalPath = path.resolve(workspacePath);
  const planningDir = path.join(canonicalPath, '.planning');

  let name = path.basename(canonicalPath);
  let coreValue: string | undefined;
  let milestone = 'Unknown';
  let currentPhase: string | undefined;
  let status = 'active';
  let lastActivity: string | undefined;

  let totalPhases = 0;
  let completedPhases = 0;
  let totalPlans = 0;
  let completedPlans = 0;
  let percent = 0;

  // 1. Read .planning/PROJECT.md if it exists
  const projectMdPath = path.join(planningDir, 'PROJECT.md');
  try {
    const projectContent = await fsp.readFile(projectMdPath, 'utf8');

    // Extract title from `# Title` or YAML title or bold
    const titleMatch = projectContent.match(/^#\s+([^\r\n]+)/m);
    if (titleMatch && titleMatch[1]) {
      name = titleMatch[1].trim();
    } else {
      const boldMatch = projectContent.match(/\*\*([^*]+)\*\*/);
      if (boldMatch && boldMatch[1]) {
        name = boldMatch[1].trim();
      }
    }

    // Extract Core Value: e.g. "## Core Value\n\nText..." or "**Core Value:** Text..."
    const coreValMatch = projectContent.match(/(?:\*\*Core\s*Value:\*\*|##\s*Core\s*Value)\s*([^\r\n#*]+)/i);
    if (coreValMatch && coreValMatch[1]) {
      coreValue = coreValMatch[1].trim();
    }

    // Extract milestone from PROJECT.md if present
    const projectMilestoneMatch = projectContent.match(/##\s*Current\s*Milestone:\s*([^\r\n]+)/i);
    if (projectMilestoneMatch && projectMilestoneMatch[1]) {
      milestone = projectMilestoneMatch[1].trim();
    }
  } catch {
    // Missing or unreadable PROJECT.md - proceed with defaults
  }

  // 2. Read .planning/STATE.md if it exists
  const stateMdPath = path.join(planningDir, 'STATE.md');
  try {
    const stateContent = await fsp.readFile(stateMdPath, 'utf8');

    // Check frontmatter or body for milestone
    const fmMilestoneMatch = stateContent.match(/^milestone:\s*["']?([^"'\r\n]+)["']?/m);
    if (fmMilestoneMatch && fmMilestoneMatch[1]) {
      milestone = fmMilestoneMatch[1].trim();
    } else {
      const bodyMilestoneMatch = stateContent.match(/(?:\*\*Current\s*milestone:\*\*|##\s*Current\s*Milestone|Milestone:)\s*([^\r\n*]+)/i);
      if (bodyMilestoneMatch && bodyMilestoneMatch[1]) {
        milestone = bodyMilestoneMatch[1].trim();
      }
    }

    // Extract current phase
    const fmPhaseMatch = stateContent.match(/^current_phase:\s*["']?([^"'\r\n]+)["']?/m);
    const fmPhaseNameMatch = stateContent.match(/^current_phase_name:\s*["']?([^"'\r\n]+)["']?/m);
    if (fmPhaseMatch && fmPhaseMatch[1]) {
      const num = fmPhaseMatch[1].trim();
      const name = fmPhaseNameMatch ? fmPhaseNameMatch[1].trim() : '';
      currentPhase = name ? `Phase ${num} (${name})` : `Phase ${num}`;
    } else {
      const bodyPhaseMatch = stateContent.match(/Phase:\s*([^\r\n—-]+)/i);
      if (bodyPhaseMatch && bodyPhaseMatch[1]) {
        const val = bodyPhaseMatch[1].trim();
        currentPhase = val.toLowerCase().startsWith('phase') ? val : `Phase ${val}`;
      }
    }

    // Extract status
    const fmStatusMatch = stateContent.match(/^status:\s*["']?([^"'\r\n]+)["']?/m);
    if (fmStatusMatch && fmStatusMatch[1]) {
      status = fmStatusMatch[1].trim();
    } else {
      const bodyStatusMatch = stateContent.match(/Status:\s*([^\r\n]+)/i);
      if (bodyStatusMatch && bodyStatusMatch[1]) {
        status = bodyStatusMatch[1].trim();
      }
    }

    // Extract last activity
    const fmActivityMatch = stateContent.match(/^last_activity:\s*["']?([^"'\r\n]+)["']?/m);
    if (fmActivityMatch && fmActivityMatch[1]) {
      lastActivity = fmActivityMatch[1].trim();
    } else {
      const bodyActivityMatch = stateContent.match(/Last activity:\s*([^\r\n]+)/i);
      if (bodyActivityMatch && bodyActivityMatch[1]) {
        lastActivity = bodyActivityMatch[1].trim();
      }
    }

    // Extract progress numbers from frontmatter progress block
    const progressBlockMatch = stateContent.match(/progress:\s*\r?\n([\s\S]*?)(?=\r?\n[a-z0-9_-]+:|\r?\n---)/i);
    if (progressBlockMatch && progressBlockMatch[1]) {
      const block = progressBlockMatch[1];
      const totPhases = block.match(/total_phases:\s*(\d+)/i);
      const compPhases = block.match(/completed_phases:\s*(\d+)/i);
      const totPlans = block.match(/total_plans:\s*(\d+)/i);
      const compPlans = block.match(/completed_plans:\s*(\d+)/i);
      const pct = block.match(/percent:\s*(\d+)/i);

      if (totPhases) totalPhases = parseInt(totPhases[1], 10);
      if (compPhases) completedPhases = parseInt(compPhases[1], 10);
      if (totPlans) totalPlans = parseInt(totPlans[1], 10);
      if (compPlans) completedPlans = parseInt(compPlans[1], 10);
      if (pct) percent = parseInt(pct[1], 10);
    } else {
      // Fallback: check body e.g. "Progress: [████░░░░░░] 40%" or "Phases: 2 / 5"
      const pctMatch = stateContent.match(/Progress:.*?(\d+)%/i);
      if (pctMatch) {
        percent = parseInt(pctMatch[1], 10);
      }
      const phasesSlashMatch = stateContent.match(/Phases:\s*(\d+)\s*\/\s*(\d+)/i);
      if (phasesSlashMatch) {
        completedPhases = parseInt(phasesSlashMatch[1], 10);
        totalPhases = parseInt(phasesSlashMatch[2], 10);
      }
    }

    if (totalPhases > 0 && percent === 0 && completedPhases > 0) {
      percent = Math.round((completedPhases / totalPhases) * 100);
    }
  } catch {
    // Missing or unreadable STATE.md - proceed with defaults
  }

  // Derive stable ID (normalized path or lowercase slug)
  const normalizedPath = canonicalPath.split(path.sep).join('/');
  const id = Buffer.from(normalizedPath).toString('base64url');

  return {
    id,
    name,
    path: normalizedPath,
    planningPath: path.join(normalizedPath, '.planning').split(path.sep).join('/'),
    milestone,
    progress: {
      phases: totalPhases,
      completedPhases,
      plans: totalPlans,
      completedPlans,
      percent,
    },
    currentPhase,
    status,
    lastActivity,
    coreValue,
  };
}

export interface ScanOptions {
  maxDepth?: number;
}

/**
 * Recursively scans a root directory up to maxDepth (capped at 5) for GSD projects containing a `.planning/` folder.
 * Ignores system and heavy folders (node_modules, .git, etc.) and avoids symlink loops.
 */
export async function scanWorkspaceRoots(
  rootDir: string,
  options: ScanOptions = {}
): Promise<ProjectScanResult> {
  const maxDepth = Math.min(Math.max(1, options.maxDepth ?? 3), 5);
  const resolvedRoot = path.resolve(rootDir);

  // Validate root exists and is a directory
  let rootStat: fs.Stats;
  try {
    rootStat = await fsp.stat(resolvedRoot);
    if (!rootStat.isDirectory()) {
      throw new Error(`Scan root '${rootDir}' is not a directory`);
    }
  } catch (err: any) {
    throw new Error(`Cannot scan root '${rootDir}': ${err.message}`);
  }

  let canonicalRoot: string;
  try {
    canonicalRoot = await fsp.realpath(resolvedRoot);
  } catch {
    canonicalRoot = resolvedRoot;
  }

  const projects: DiscoveredProject[] = [];
  const visitedRealPaths = new Set<string>();
  let scannedCount = 0;

  async function traverse(currentDir: string, currentDepth: number): Promise<void> {
    scannedCount++;

    let realCurrent: string;
    try {
      realCurrent = await fsp.realpath(currentDir);
    } catch {
      realCurrent = currentDir;
    }

    // Mitigation T-12-02: Symlink loop detection
    if (visitedRealPaths.has(realCurrent)) {
      return;
    }
    visitedRealPaths.add(realCurrent);

    let entries: fs.Dirent[];
    try {
      entries = await fsp.readdir(currentDir, { withFileTypes: true });
    } catch {
      // Permission denied (EACCES / EPERM) or unreadable directory - skip gracefully
      return;
    }

    // Check if current directory has a .planning directory
    const hasPlanning = entries.some(
      (entry) => entry.name === '.planning' && (entry.isDirectory() || entry.isSymbolicLink())
    );

    if (hasPlanning) {
      try {
        const summary = await extractProjectSummary(currentDir);
        projects.push(summary);
      } catch {
        // Failed to extract summary - ignore and continue
      }
      // Once a project workspace is found, do not traverse into its subdirectories
      return;
    }

    // If depth limit reached, stop descending
    if (currentDepth >= maxDepth) {
      return;
    }

    // Otherwise, recurse into valid subdirectories
    for (const entry of entries) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) {
        continue;
      }

      const dirName = entry.name;
      if (IGNORED_DIRECTORIES.has(dirName) || dirName.startsWith('.')) {
        continue;
      }

      const childPath = path.join(currentDir, dirName);
      await traverse(childPath, currentDepth + 1);
    }
  }

  await traverse(canonicalRoot, 0);

  const normalizedRoot = canonicalRoot.split(path.sep).join('/');
  return {
    root: normalizedRoot,
    scannedCount,
    projects,
  };
}
