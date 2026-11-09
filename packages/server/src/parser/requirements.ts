import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import type { Requirement, Status } from '@gsd-viz/shared';

/**
 * Parses REQUIREMENTS.md extracting categories, atomic requirements, and traceability.
 */
export function parseRequirements(content: string): Requirement[] {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(content);

  const requirementsMap = new Map<string, Requirement>();
  const traceabilityMap = new Map<string, { phase?: string; status?: Status }>();

  let currentCategory = '';

  for (const node of tree.children as any[]) {
    if (node.type === 'heading') {
      const headingText = extractText(node).trim();
      if (node.depth === 3) {
        currentCategory = headingText;
      }
    } else if (node.type === 'list') {
      for (const item of node.children) {
        const itemText = extractText(item).trim();
        const isCompleted = item.checked === true;
        const status: Status = isCompleted ? 'completed' : 'pending';

        // Format: - [ ] **INGEST-01**: Description (which extractText renders as "[ ] INGEST-01: Description" or "**INGEST-01**: Description")
        const match = itemText.match(/(?:\[[ xX]\]\s*)?(?:\*\*)?([A-Za-z0-9_-]+)(?:\*\*)?:\s*(.*)/);
        if (match) {
          const reqId = match[1].trim();
          const desc = match[2].trim();

          requirementsMap.set(reqId, {
            id: reqId,
            title: reqId,
            description: desc,
            status,
            category: currentCategory || undefined,
          });
        }
      }
    } else if (node.type === 'table') {
      // Traceability table: | Requirement | Phase | Status |
      const rows = node.children || [];
      for (let i = 1; i < rows.length; i++) {
        const cells = rows[i].children || [];
        if (cells.length >= 3) {
          const reqId = extractText(cells[0]).trim();
          const phase = extractText(cells[1]).trim();
          const rawStatus = extractText(cells[2]).trim().toLowerCase();
          const status: Status = rawStatus === 'complete' ? 'completed' : 'pending';

          if (reqId) {
            traceabilityMap.set(reqId, { phase, status });
          }
        }
      }
    }
  }

  // Merge traceability information into requirements
  for (const [id, trace] of traceabilityMap.entries()) {
    const existing = requirementsMap.get(id);
    if (existing) {
      if (trace.phase) existing.phase = trace.phase;
      if (existing.status === 'pending' && trace.status === 'completed') {
        existing.status = 'completed';
      }
    } else {
      requirementsMap.set(id, {
        id,
        title: id,
        status: trace.status || 'pending',
        phase: trace.phase,
      });
    }
  }

  return Array.from(requirementsMap.values());
}

function extractText(node: any): string {
  if (!node) return '';
  if (node.value) return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractText).join('');
  }
  return '';
}
