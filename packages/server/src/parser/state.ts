import type { ProjectState, ProjectMetrics } from '@gsd-viz/shared';
import { parseFrontmatter } from './frontmatter.js';

interface RawStateFrontmatter {
  gsd_state_version?: string;
  milestone?: string;
  milestone_name?: string;
  status?: string;
  progress?: {
    total_phases?: number;
    completed_phases?: number;
    total_plans?: number;
    completed_plans?: number;
    percent?: number;
  };
}

/**
 * Parses STATE.md extracting dual-source frontmatter metrics and markdown sections.
 */
export function parseState(rawContent: string): ProjectState {
  const { data, content } = parseFrontmatter<RawStateFrontmatter>(rawContent);

  const rawProgress = data.progress || {};
  const metrics: ProjectMetrics = {
    totalPhases: Number(rawProgress.total_phases || 0),
    completedPhases: Number(rawProgress.completed_phases || 0),
    totalPlans: Number(rawProgress.total_plans || 0),
    completedPlans: Number(rawProgress.completed_plans || 0),
    totalRequirements: 0,
    completedRequirements: 0,
    percentComplete: Number(rawProgress.percent || 0),
  };

  let currentPosition: string | undefined;
  const decisions: string[] = [];
  const blockers: string[] = [];
  let activePhase: string | null = null;
  let activePlan: string | null = null;

  // Extract sections
  const posMatch = content.match(/##\s+Current Position\s*([\s\S]*?)(?=##|$)/i);
  if (posMatch) {
    currentPosition = posMatch[1].trim();

    const phaseMatch = currentPosition.match(/Phase:\s*([^\n\r]+)/i);
    if (phaseMatch) {
      activePhase = phaseMatch[1].trim();
    }

    const planMatch = currentPosition.match(/Plan:\s*([^\n\r]+)/i);
    if (planMatch) {
      activePlan = planMatch[1].trim();
    }
  }

  const decMatch = content.match(/###\s+Decisions\s*([\s\S]*?)(?=###|##|$)/i);
  if (decMatch) {
    const lines = decMatch[1].split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('- [') || (trimmed.startsWith('- ') && !trimmed.toLowerCase().includes('decisions are logged'))) {
        decisions.push(trimmed.replace(/^-\s*/, ''));
      }
    }
  }

  const blockMatch = content.match(/###\s+Blockers\/Concerns\s*([\s\S]*?)(?=###|##|$)/i);
  if (blockMatch) {
    const lines = blockMatch[1].split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('- ') && !trimmed.toLowerCase().includes('none yet')) {
        blockers.push(trimmed.replace(/^-\s*/, ''));
      }
    }
  }

  // Extract body milestone if present
  let milestone = data.milestone;
  let milestone_name = data.milestone_name;
  if (!milestone) {
    const fmMilestoneMatch = content.match(/^milestone:\s*["']?([^"'\r\n]+)["']?/m);
    if (fmMilestoneMatch) {
      milestone = fmMilestoneMatch[1].trim();
    } else {
      const bodyMilestoneMatch = content.match(/(?:\*\*Current\s*milestone:\*\*|##\s*Current\s*Milestone|Milestone:)\s*([^\r\n*]+)/i);
      if (bodyMilestoneMatch) {
        milestone = bodyMilestoneMatch[1].trim();
      }
    }
  }

  return {
    activePhase,
    activePlan,
    milestone,
    milestone_name,
    currentPosition,
    decisions,
    blockers,
    metrics,
  };
}
