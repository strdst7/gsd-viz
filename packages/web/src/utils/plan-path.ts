/**
 * Computes the relative document path for a plan file under .planning/phases/
 * Handles IDs that already include the '-PLAN' suffix (e.g. '01-01-PLAN' -> '01-01-PLAN.md')
 * as well as bare IDs (e.g. '01-01' -> '01-01-PLAN.md').
 */
export function getPlanDocumentPath(phaseSlugOrNumber: string | number, planId: string): string {
  const normalizedId = planId.endsWith('-PLAN')
    ? `${planId}.md`
    : planId.endsWith('.md')
    ? planId
    : `${planId}-PLAN.md`;

  const slug = String(phaseSlugOrNumber);
  return `.planning/phases/${slug}/${normalizedId}`;
}

/**
 * Computes the canonical path for a phase's CONTEXT.md document under .planning/phases/
 * In GSD, phase context files are named '{phaseNum}-CONTEXT.md' (e.g. '01-CONTEXT.md')
 * inside their folder (e.g. '.planning/phases/01-core-e2e-walking-skeleton/01-CONTEXT.md').
 */
export function getPhaseContextDocumentPath(phaseSlugOrNumber: string | number, phaseNumber?: number | string): string {
  const slug = String(phaseSlugOrNumber);
  
  // Extract 2-digit number from slug (e.g. '01-core-...' -> '01') or from phaseNumber
  let numStr = phaseNumber !== undefined ? String(phaseNumber).padStart(2, '0') : '';
  if (!numStr) {
    const match = slug.match(/^0*([0-9]+)/);
    numStr = match ? match[1].padStart(2, '0') : '01';
  }

  return `.planning/phases/${slug}/${numStr}-CONTEXT.md`;
}
