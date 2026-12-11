import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import type { Phase, Status } from '@gsd-viz/shared';

export interface ParsedRoadmap {
  name: string;
  overview?: string;
  activeMilestone?: {
    id: string;
    name: string;
    version?: string;
    status: Status;
  };
  milestoneEntries?: Array<{
    id: string;
    name: string;
    version?: string;
    status: Status;
  }>;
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
  let activeMilestone: ParsedRoadmap['activeMilestone'] = undefined;
  const milestoneEntries: NonNullable<ParsedRoadmap['milestoneEntries']> = [];

  // Extract Title and active milestone from first H1
  const h1 = tree.children.find((node: any) => node.type === 'heading' && node.depth === 1);
  if (h1 && 'children' in h1) {
    const rawTitle = extractText(h1).trim();
    const match = rawTitle.match(/Roadmap:\s*(.*)/i);
    if (match) {
      projectName = match[1].trim();
    }
    // Also detect H1 milestone header, e.g. "# Roadmap — Milestone v1.3: Poly-Harness..." or "# Milestone v1.1: Multi-Repo Hub..."
    const h1MilestoneMatch = rawTitle.match(/Milestone\s+(v[0-9A-Za-z_.-]+)(?:\s*[-—:\s]+(.*))?/i);
    if (h1MilestoneMatch) {
      const mId = h1MilestoneMatch[1];
      const mTitle = h1MilestoneMatch[2] ? h1MilestoneMatch[2].trim() : rawTitle;
      activeMilestone = {
        id: mId,
        name: `${mId} — ${mTitle}`,
        version: mId,
        status: 'in-progress',
      };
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

        // Check for Milestone section header (e.g. "## Milestone v1.2: Unified Shell Architecture...")
        const mHeadingMatch = headingText.match(/^Milestone\s+(v[0-9A-Za-z_.-]+)(?:\s*[-—:\s]+(.*))?/i);
        if (mHeadingMatch) {
          const mId = mHeadingMatch[1];
          const mTitle = mHeadingMatch[2] ? mHeadingMatch[2].trim() : headingText;
          if (!activeMilestone) {
            activeMilestone = {
              id: mId,
              name: `${mId} — ${mTitle}`,
              version: mId,
              status: 'in-progress',
            };
          }
        }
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
    } else if (node.type === 'list' && currentSection.includes('milestones')) {
      // Milestones checklist: - [ ] **v1.2 Unified Shell...** or - [x] **v1.0 Baseline...**
      for (const item of node.children) {
        const itemText = extractText(item).trim();
        const isChecked = item.checked === true;
        const status: Status = isChecked ? 'completed' : 'in-progress';

        // Note: extractText strips markdown asterisks, so itemText is e.g. "v1.0 Baseline - Initial release."
        const match = itemText.match(/^(v[0-9A-Za-z_.-]+)(?:\s*[-—:\s]+(.*))?/i);
        if (match) {
          const mId = match[1];
          const mDesc = match[2] ? match[2].trim() : '';
          const mName = mDesc ? `${mId} — ${mDesc}` : mId;

          const entry = {
            id: mId,
            name: mName,
            version: mId,
            status,
          };
          milestoneEntries.push(entry);

          // If this is an unchecked/in-progress milestone, track it as activeMilestone candidate
          if (!isChecked && !activeMilestone) {
            activeMilestone = entry;
          }
        }
      }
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
    } else if (node.type === 'table' && currentSection.includes('phases') && !currentPhaseDetail) {
      // Table format: | # | Phase | Goal | Requirements | Success Criteria |
      // Header check
      const rows = node.children || [];
      if (rows.length > 1) {
        const headerRow = rows[0];
        const headerCells = (headerRow.children || []).map((c: any) => extractText(c).trim().toLowerCase());
        const numIdx = headerCells.findIndex((c: string) => c === '#' || c === 'phase #' || c === 'phase');
        const nameIdx = headerCells.findIndex((c: string) => c === 'phase' || c === 'name' || c === 'phase name');
        const goalIdx = headerCells.findIndex((c: string) => c === 'goal' || c === 'description');
        const reqIdx = headerCells.findIndex((c: string) => c === 'requirements' || c === 'reqs');
        const statusIdx = headerCells.findIndex((c: string) => c === 'status' || c === 'state');

        // If num and name are identical index (e.g. column named 'Phase'), disambiguate
        const actualNumIdx = numIdx !== -1 ? numIdx : 0;
        const actualNameIdx = nameIdx !== -1 && nameIdx !== actualNumIdx ? nameIdx : 1;

        for (let i = 1; i < rows.length; i++) {
          const cells = (rows[i].children || []).map((c: any) => extractText(c).trim());
          const rawNum = cells[actualNumIdx];
          if (!rawNum) continue;

          // Strip non-alphanumeric except hyphen/dot e.g. "10" or "Phase 10"
          const cleanNumMatch = rawNum.match(/([0-9A-Za-z_.-]+)/);
          const cleanNumStr = cleanNumMatch ? cleanNumMatch[1] : rawNum;
          const phaseNum = isNaN(Number(cleanNumStr)) ? cleanNumStr : Number(cleanNumStr);

          const phaseName = cells[actualNameIdx] || `Phase ${cleanNumStr}`;
          const goal = goalIdx !== -1 ? cells[goalIdx] : undefined;
          const reqs = reqIdx !== -1 && cells[reqIdx]
            ? cells[reqIdx].split(',').map((r: string) => r.trim()).filter(Boolean)
            : [];

          let phaseStatus: Phase['status'] = 'planned';
          if (statusIdx !== -1 && cells[statusIdx]) {
            const rawStatus = cells[statusIdx].toLowerCase();
            if (rawStatus.includes('complete') || rawStatus.includes('done') || rawStatus.includes('✓') || rawStatus.includes('pass')) {
              phaseStatus = 'completed';
            } else if (rawStatus.includes('progress') || rawStatus.includes('active') || rawStatus.includes('running')) {
              phaseStatus = 'in-progress';
            }
          }

          phasesMap.set(phaseNum, {
            number: phaseNum,
            name: phaseName,
            slug: `${cleanNumStr}-${phaseName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            status: phaseStatus,
            goal,
            requirements: reqs,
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

    const statusMatch = fullText.match(/(?:\*\*Status\*\*|Status):\s*([^\n\r]+)/i);
    if (statusMatch) {
      const s = statusMatch[1].toLowerCase();
      if (s.includes('complete')) {
        phase.status = 'completed';
      } else if (s.includes('progress') || s.includes('active')) {
        phase.status = 'in-progress';
      } else if (s.includes('block')) {
        phase.status = 'blocked';
      } else {
        phase.status = 'planned';
      }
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
    activeMilestone,
    milestoneEntries: milestoneEntries.length > 0 ? milestoneEntries : undefined,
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
