import type { ProjectSnapshot } from '@gsd-viz/shared';
import { getPlanDocumentPath } from '../../utils/plan-path.ts';

export type SearchCategory = 'phase' | 'plan' | 'task' | 'requirement' | 'document';

export interface SearchItem {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle?: string;
  badge?: string;
  path?: string;
  phaseId?: string;
  keywords: string[];
}

/**
 * Builds an in-memory search index from the current ProjectSnapshot.
 * Indexes:
 * - Phases: number, name, slug, goal
 * - Plans: id, phase, wave, objective, requirements
 * - Tasks: name, parent plan, type, action, done
 * - Requirements: id, title, description, category, status
 * - Documents: ROADMAP.md, STATE.md, PROJECT.md, REQUIREMENTS.md
 */
export function buildSearchIndex(snapshot: ProjectSnapshot | null): SearchItem[] {
  if (!snapshot) return [];

  const items: SearchItem[] = [];

  // 1. Documents (Core Markdown Specs)
  const coreDocs: Array<{ title: string; path: string; subtitle: string }> = [
    { title: 'ROADMAP.md', path: '.planning/ROADMAP.md', subtitle: 'Project Milestones & Phases Roadmap' },
    { title: 'STATE.md', path: '.planning/STATE.md', subtitle: 'Current Execution State & Progress' },
    { title: 'PROJECT.md', path: '.planning/PROJECT.md', subtitle: 'Core Project Charter & Architecture' },
    { title: 'REQUIREMENTS.md', path: '.planning/REQUIREMENTS.md', subtitle: 'System & Feature Requirements Matrix' },
  ];

  for (const doc of coreDocs) {
    items.push({
      id: `doc-${doc.path}`,
      category: 'document',
      title: doc.title,
      subtitle: doc.subtitle,
      badge: 'DOC',
      path: doc.path,
      keywords: [doc.title.toLowerCase(), doc.subtitle.toLowerCase(), 'markdown', 'spec', 'planning'],
    });
  }

  // 2. Phases
  for (const phase of snapshot.phases || []) {
    const phaseNumStr = String(phase.number);
    const phaseId = phase.slug || phaseNumStr;
    const title = `Phase ${phaseNumStr}: ${phase.name}`;
    const subtitle = phase.goal || `Status: ${phase.status}`;
    const keywords = [
      `phase ${phaseNumStr}`,
      `phase-${phaseNumStr}`,
      phaseNumStr,
      phase.name.toLowerCase(),
      phase.slug.toLowerCase(),
      phase.status.toLowerCase(),
      ...(phase.goal ? [phase.goal.toLowerCase()] : []),
    ];

    items.push({
      id: `phase-${phaseId}`,
      category: 'phase',
      title,
      subtitle,
      badge: phase.status,
      phaseId,
      keywords,
    });

    // 3. Plans
    for (const plan of phase.plans || []) {
      const planTitle = `Plan ${plan.id}`;
      const planSubtitle = plan.objective || `Phase ${phaseNumStr} • Wave ${plan.wave || 1}`;
      const planKeywords = [
        plan.id.toLowerCase(),
        `plan ${plan.id.toLowerCase()}`,
        `phase ${phaseNumStr}`,
        `wave ${plan.wave || 1}`,
        plan.status.toLowerCase(),
        ...(plan.objective ? [plan.objective.toLowerCase()] : []),
        ...(plan.requirements || []).map((r) => r.toLowerCase()),
      ];

      // Format document path for plan if applicable: .planning/phases/XX-slug/XX-YY-PLAN.md
      const planDocPath = getPlanDocumentPath(phase.slug, plan.id);

      items.push({
        id: `plan-${plan.id}`,
        category: 'plan',
        title: planTitle,
        subtitle: planSubtitle,
        badge: plan.status,
        phaseId,
        path: planDocPath,
        keywords: planKeywords,
      });

      // 4. Tasks inside Plans
      for (let idx = 0; idx < (plan.tasks || []).length; idx++) {
        const task = plan.tasks[idx];
        const taskId = task.id || `${plan.id}-task-${idx + 1}`;
        const taskTitle = task.name;
        const taskSubtitle = `Plan ${plan.id} • ${task.type || 'auto'}${task.status ? ` • ${task.status}` : ''}`;
        const taskKeywords = [
          task.name.toLowerCase(),
          taskId.toLowerCase(),
          plan.id.toLowerCase(),
          `plan ${plan.id.toLowerCase()}`,
          `task ${idx + 1}`,
          task.type.toLowerCase(),
          ...(task.status ? [task.status.toLowerCase()] : []),
          ...(task.action ? [task.action.toLowerCase()] : []),
        ];

        items.push({
          id: `task-${taskId}`,
          category: 'task',
          title: taskTitle,
          subtitle: taskSubtitle,
          badge: task.status || task.type,
          phaseId,
          path: planDocPath,
          keywords: taskKeywords,
        });
      }
    }
  }

  // 5. Requirements
  for (const req of snapshot.requirements || []) {
    const reqTitle = `${req.id}: ${req.title}`;
    const reqSubtitle = req.description || (req.category ? `Category: ${req.category}` : undefined);
    const reqKeywords = [
      req.id.toLowerCase(),
      req.title.toLowerCase(),
      req.status.toLowerCase(),
      ...(req.category ? [req.category.toLowerCase()] : []),
      ...(req.description ? [req.description.toLowerCase()] : []),
    ];

    items.push({
      id: `req-${req.id}`,
      category: 'requirement',
      title: reqTitle,
      subtitle: reqSubtitle,
      badge: req.status || 'REQ',
      path: '.planning/REQUIREMENTS.md',
      keywords: reqKeywords,
    });
  }

  return items;
}

interface ScoredItem {
  item: SearchItem;
  score: number;
}

/**
 * Searches and ranks indexed items using fast prefix, substring, and token scoring.
 * Executed in sub-50ms even for thousands of items.
 */
export function searchItems(
  items: SearchItem[],
  query: string,
  limit: number = 50
): SearchItem[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    // Return first N items grouped in canonical order when query is empty
    return items.slice(0, limit);
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const scored: ScoredItem[] = [];

  for (const item of items) {
    const titleLower = item.title.toLowerCase();
    const subLower = item.subtitle ? item.subtitle.toLowerCase() : '';
    const badgeLower = item.badge ? item.badge.toLowerCase() : '';
    const idLower = item.id.toLowerCase();

    let score = 0;

    // Exact full query match on title or ID
    if (titleLower === trimmed || idLower.includes(trimmed)) {
      score += 200;
    } else if (titleLower.startsWith(trimmed)) {
      score += 120;
    } else if (titleLower.includes(trimmed)) {
      score += 80;
    }

    // Token matching
    let allTokensMatched = true;
    for (const token of tokens) {
      let tokenMatched = false;

      // Title match
      if (titleLower.includes(token)) {
        tokenMatched = true;
        score += titleLower.startsWith(token) ? 40 : 25;
      }

      // Badge / Status match (e.g. 'in-progress', 'completed', 'W1')
      if (badgeLower && badgeLower.includes(token)) {
        tokenMatched = true;
        score += 20;
      }

      // Subtitle match
      if (subLower && subLower.includes(token)) {
        tokenMatched = true;
        score += 15;
      }

      // Keyword matches
      if (!tokenMatched) {
        for (const kw of item.keywords) {
          if (kw.includes(token)) {
            tokenMatched = true;
            score += kw.startsWith(token) ? 15 : 10;
            break;
          }
        }
      }

      if (!tokenMatched) {
        allTokensMatched = false;
        break;
      }
    }

    if (allTokensMatched && score > 0) {
      // Category weight bonus (e.g., phases and docs rank slightly higher on generic match)
      if (item.category === 'phase') score += 10;
      else if (item.category === 'document') score += 8;
      else if (item.category === 'plan') score += 6;
      else if (item.category === 'requirement') score += 4;

      scored.push({ item, score });
    }
  }

  // Sort descending by score
  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.item);
}
