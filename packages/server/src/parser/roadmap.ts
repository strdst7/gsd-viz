import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import type { Phase, Status } from '@gsd-viz/shared';

export interface ParsedRoadmap {
  name: string;
  overview?: string;
  phases: Phase[];
}

/**
 * Parses ROADMAP.md into structured phases and metadata.
 */
export function parseRoadmap(content: string): ParsedRoadmap {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(content);

  let projectName = 'gsd-viz';
  let overview = '';
  const phasesMap = new Map<number | string, Phase>();

  // Extract Title from first H1
  const h1 = tree.children.find((node: any) => node.type === 'heading' && node.depth === 1);
  if (h1 && 'children' in h1) {
    const rawTitle = extractText(h1);
    const match = rawTitle.match(/Roadmap:\s*(.*)/i);
    if (match) {
      projectName = match[1].trim();
    }
  }

  // Iterate top-level nodes
  let currentSection = '';
  let currentPhaseDetail: { number: number | string; name: string } | null = null;
  const phaseDetailBodies = new Map<number | string, string[]>();

  for (const node of tree.children as any[]) {
    if (node.type === 'heading') {
      const headingText = extractText(node).trim();
      if (node.depth === 2) {
        currentSection = headingText.toLowerCase();
        currentPhaseDetail = null;
      } else if (node.depth === 3) {
        // e.g. "Phase 1: Core E2E Walking Skeleton"
        const phaseMatch = headingText.match(/Phase\s+([0-9A-Za-z_-]+):\s*(.*)/i);
        if (phaseMatch) {
          const pNum = isNaN(Number(phaseMatch[1])) ? phaseMatch[1] : Number(phaseMatch[1]);
          currentPhaseDetail = {
            number: pNum,
            name: phaseMatch[2].trim(),
          };
          if (!phaseDetailBodies.has(pNum)) {
            phaseDetailBodies.set(pNum, []);
          }
        } else {
          currentPhaseDetail = null;
        }
      }
    } else if (node.type === 'paragraph' && currentSection.includes('overview') && !overview) {
      overview = extractText(node).trim();
    } else if (node.type === 'list' && currentSection.includes('phases') && !currentPhaseDetail) {
      // Phase checklist: - [ ] **Phase X: Name** - Description
      for (const item of node.children) {
        const itemText = extractText(item).trim();
        const isCompleted = item.checked === true;
        const status: Status = isCompleted ? 'completed' : 'planned';

        const match = itemText.match(/Phase\s+([0-9A-Za-z_-]+):\s*([^-]+)(?:\s*-\s*(.*))?/i);
        if (match) {
          const rawNum = match[1];
          const phaseNum = isNaN(Number(rawNum)) ? rawNum : Number(rawNum);
          const phaseName = match[2].trim();
          const description = match[3] ? match[3].trim() : undefined;

          phasesMap.set(phaseNum, {
            number: phaseNum,
            name: phaseName,
            slug: `${rawNum}-${phaseName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            status,
            goal: description,
            requirements: [],
            plans: [],
          });
        }
      }
    } else if (currentPhaseDetail) {
      // Collect lines/text in phase details to extract Goal, Scope, Requirements
      const text = extractText(node);
      const list = phaseDetailBodies.get(currentPhaseDetail.number);
      if (list) {
        list.push(text);
      }
    }
  }

  // Enrich phases with detail sections
  for (const [phaseNum, bodyLines] of phaseDetailBodies.entries()) {
    const fullText = bodyLines.join('\n');
    let phase = phasesMap.get(phaseNum);
    if (!phase) {
      phase = phasesMap.get(Number(phaseNum)) || phasesMap.get(String(phaseNum));
    }

    if (!phase) {
      const numStr = String(phaseNum);
      phase = {
        number: phaseNum,
        name: `Phase ${numStr}`,
        slug: `phase-${numStr}`,
        status: 'planned',
        requirements: [],
        plans: [],
      };
      phasesMap.set(phaseNum, phase);
    }

    const goalMatch = fullText.match(/(?:\*\*Goal\*\*|Goal):\s*([^\n\r]+)/i);
    if (goalMatch) {
      phase.goal = goalMatch[1].trim();
    }

    const reqMatch = fullText.match(/(?:\*\*Requirements\*\*|Requirements):\s*([^\n\r]+)/i);
    if (reqMatch) {
      phase.requirements = reqMatch[1]
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean);
    }
  }

  const sortedPhases = Array.from(phasesMap.values()).sort((a, b) => {
    if (typeof a.number === 'number' && typeof b.number === 'number') {
      return a.number - b.number;
    }
    return String(a.number).localeCompare(String(b.number));
  });

  return {
    name: projectName,
    overview,
    phases: sortedPhases,
  };
}

function extractText(node: any): string {
  if (!node) return '';
  if (node.value) return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractText).join('');
  }
  return '';
}
