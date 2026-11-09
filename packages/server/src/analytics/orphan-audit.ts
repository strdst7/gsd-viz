import type { ProjectSnapshot, Anomaly } from '@gsd-viz/shared';

/**
 * Audits a ProjectSnapshot for:
 * 1. Unmapped requirements in REQUIREMENTS.md that are not scheduled in any roadmap phase or plan (ALERT-02) -> 'unmapped_requirement', 'warning'
 * 2. Broken requirement references: any plan.requirements item referencing an ID not present in snapshot.requirements -> 'missing_dependency', 'warning'
 * 3. Broken plan dependencies: examine each plan.depends_on. If a dependency does not correspond to any known plan id or normalized plan code -> 'missing_dependency', 'critical'
 *
 * Implements T-06-02 mitigation by sanitizing IDs and descriptions.
 */
export function auditOrphansAndIntegrity(snapshot: ProjectSnapshot): Anomaly[] {
  const anomalies: Anomaly[] = [];
  const timestamp = new Date().toISOString();

  // 1. Collect all known requirement IDs defined in snapshot.requirements
  const definedReqIds = new Set<string>();
  for (const req of snapshot.requirements || []) {
    if (req.id) {
      definedReqIds.add(req.id.trim());
    }
  }

  // 2. Collect all requirements referenced in phases and plans
  const mappedReqIds = new Set<string>();

  // Also collect all known plan IDs and aliases (e.g., '01-01', '01-01-PLAN', '01')
  const knownPlanIds = new Set<string>();
  const allPlans: Array<{ planId: string; phaseId: string; requirements: string[]; depends_on: string[] }> = [];

  for (const phase of snapshot.phases || []) {
    if (Array.isArray(phase.requirements)) {
      for (const r of phase.requirements) {
        if (typeof r === 'string' && r.trim()) {
          mappedReqIds.add(r.trim());
        }
      }
    }

    for (const plan of phase.plans || []) {
      const pid = plan.id ? plan.id.trim() : '';
      if (pid) {
        knownPlanIds.add(pid);
        // Normalize: if plan.id is '01-01-PLAN', also register '01-01'
        const basePlanCode = pid.replace(/-PLAN$/i, '');
        knownPlanIds.add(basePlanCode);
      }
      if (plan.plan !== undefined && plan.plan !== null) {
        const pVal = String(plan.plan).trim();
        knownPlanIds.add(pVal);
        // If phase has a number, e.g. phase: '01' and plan: '01', key '01-01'
        const phNum = String(phase.number).padStart(2, '0');
        const plNum = pVal.padStart(2, '0');
        knownPlanIds.add(`${phNum}-${plNum}`);
      }

      const planReqs = (plan.requirements || []).map((r) => String(r).trim()).filter(Boolean);
      for (const r of planReqs) {
        mappedReqIds.add(r);
      }

      const planDeps = (plan.depends_on || []).map((d) => String(d).trim()).filter(Boolean);

      allPlans.push({
        planId: pid || String(plan.plan || 'unknown'),
        phaseId: String(phase.number || phase.slug || ''),
        requirements: planReqs,
        depends_on: planDeps,
      });
    }
  }

  // 3. Detect unmapped requirements
  // Defined in snapshot.requirements, but not referenced anywhere in phases or plans
  for (const req of snapshot.requirements || []) {
    const reqId = req.id ? req.id.trim() : '';
    if (!reqId) continue;

    if (!mappedReqIds.has(reqId)) {
      const safeTitle = sanitizeText(req.title || reqId);
      anomalies.push({
        id: `unmapped-req-${reqId}`,
        type: 'unmapped_requirement',
        severity: 'warning',
        title: 'Unmapped Requirement',
        description: `Requirement '${reqId}' (${safeTitle}) is defined in REQUIREMENTS.md but not mapped to any phase or plan`,
        affectedNodes: [reqId],
        timestamp,
      });
    }
  }

  // 4. Detect broken requirement references in plans
  for (const plan of allPlans) {
    for (const reqRef of plan.requirements) {
      if (!definedReqIds.has(reqRef)) {
        anomalies.push({
          id: `missing-req-${plan.planId}-${reqRef}`,
          type: 'missing_dependency',
          severity: 'warning',
          title: 'Referenced Requirement Not Found',
          description: `Plan '${plan.planId}' references requirement '${reqRef}', which is not defined in REQUIREMENTS.md`,
          affectedNodes: [plan.planId, reqRef],
          timestamp,
        });
      }
    }
  }

  // 5. Detect broken plan dependencies
  for (const plan of allPlans) {
    for (const dep of plan.depends_on) {
      const normalizedDep = dep.replace(/-PLAN$/i, '');
      const isKnown =
        knownPlanIds.has(dep) ||
        knownPlanIds.has(normalizedDep) ||
        isNormalizedMatch(normalizedDep, knownPlanIds);

      if (!isKnown) {
        anomalies.push({
          id: `missing-plan-dep-${plan.planId}-${dep}`,
          type: 'missing_dependency',
          severity: 'critical',
          title: 'Missing Prerequisite Plan',
          description: `Plan '${plan.planId}' depends on '${dep}', which does not exist in any phase roadmap`,
          affectedNodes: [plan.planId, dep],
          timestamp,
        });
      }
    }
  }

  return anomalies;
}

/**
 * Checks if normalized plan code matches any known ID
 */
function isNormalizedMatch(dep: string, knownSet: Set<string>): boolean {
  for (const item of knownSet) {
    if (item === dep || item.replace(/-PLAN$/i, '') === dep) {
      return true;
    }
  }
  return false;
}

/**
 * T-06-02 mitigation: sanitize strings to prevent metadata leakage or formatting issues
 */
function sanitizeText(input: string): string {
  return input.replace(/[\r\n\t]/g, ' ').slice(0, 150).trim();
}
