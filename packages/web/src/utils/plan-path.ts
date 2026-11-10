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
