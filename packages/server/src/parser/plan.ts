import type { Plan, Task, Status } from '@gsd-viz/shared';
import { parseFrontmatter } from './frontmatter.js';

interface RawPlanFrontmatter {
  phase?: string;
  plan?: number | string;
  wave?: number;
  depends_on?: string[];
  requirements?: string[];
  files_modified?: string[];
  type?: string;
  autonomous?: boolean;
}

/**
 * Parses {phase}-*PLAN.md into structured Plan and Task models.
 */
export function parsePlan(rawContent: string, filename = 'PLAN.md'): Plan {
  const { data, content } = parseFrontmatter<RawPlanFrontmatter>(rawContent);

  // Extract objective
  let objective: string | undefined;
  const objMatch = content.match(/<objective>([\s\S]*?)<\/objective>/i);
  if (objMatch) {
    objective = objMatch[1].trim();
  }

  // Extract tasks from <tasks>...</tasks> block
  const tasks: Task[] = [];
  const taskRegex = /<task\s+([^>]*?)>([\s\S]*?)<\/task>/gi;
  let match: RegExpExecArray | null;

  while ((match = taskRegex.exec(content)) !== null) {
    const rawAttrs = match[1];
    const taskBody = match[2];

    const typeMatch = rawAttrs.match(/type=["']([^"']+)["']/i);
    const rawType = typeMatch ? typeMatch[1] : 'auto';
    let type: 'auto' | 'checkpoint' | 'tracer' = 'auto';
    if (rawType.startsWith('checkpoint')) {
      type = 'checkpoint';
    } else if (rawType === 'tracer') {
      type = 'tracer';
    }

    const nameMatch = taskBody.match(/<name>([\s\S]*?)<\/name>/i);
    const name = nameMatch ? nameMatch[1].trim() : 'Unnamed Task';

    const filesMatch = taskBody.match(/<files>([\s\S]*?)<\/files>/i);
    const files = filesMatch
      ? filesMatch[1]
          .split(',')
          .map((f) => f.trim())
          .filter(Boolean)
      : [];

    const actionMatch = taskBody.match(/<action>([\s\S]*?)<\/action>/i);
    const action = actionMatch ? actionMatch[1].trim() : undefined;

    const verifyMatch = taskBody.match(/<verify>([\s\S]*?)<\/verify>/i);
    const verify = verifyMatch ? verifyMatch[1].trim() : undefined;

    const doneMatch = taskBody.match(/<done>([\s\S]*?)<\/done>/i);
    const done = doneMatch ? doneMatch[1].trim() : undefined;

    tasks.push({
      name,
      type,
      files,
      status: 'pending',
      action,
      verify,
      done,
    });
  }

  // Fallback: if no XML task blocks, try checklist markdown items
  if (tasks.length === 0) {
    const checklistRegex = /^[-*]\s*\[([ xX])\]\s*(.*)$/gm;
    let checkMatch: RegExpExecArray | null;
    while ((checkMatch = checklistRegex.exec(content)) !== null) {
      const isDone = checkMatch[1].toLowerCase() === 'x';
      tasks.push({
        name: checkMatch[2].trim(),
        type: 'auto',
        files: [],
        status: isDone ? 'completed' : 'pending',
      });
    }
  }

  const planId = filename.replace(/\.md$/i, '');
  const phaseStr = data.phase ? String(data.phase) : '';
  const planVal = data.plan !== undefined ? data.plan : planId;

  return {
    id: planId,
    phase: phaseStr,
    plan: planVal,
    wave: typeof data.wave === 'number' ? data.wave : 1,
    depends_on: Array.isArray(data.depends_on) ? data.depends_on : [],
    requirements: Array.isArray(data.requirements) ? data.requirements : [],
    files_modified: Array.isArray(data.files_modified) ? data.files_modified : [],
    tasks,
    status: 'planned',
    objective,
  };
}
