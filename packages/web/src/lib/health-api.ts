export interface DiagnosticIssue {
  id: string;
  category: 'schema' | 'codebase' | 'context' | 'orphan' | 'requirements';
  severity: 'critical' | 'warning' | 'info';
  message: string;
  file?: string;
  details?: Record<string, any>;
  remediable: boolean;
  remediationAction?: string;
}

export interface HealthReport {
  score: number;
  status: 'healthy' | 'degraded' | 'critical';
  timestamp: string;
  durationMs: number;
  summary: {
    totalIssues: number;
    criticalCount: number;
    warningCount: number;
    infoCount: number;
  };
  issues: DiagnosticIssue[];
  metrics: {
    schemaValid: boolean;
    codebaseDriftDetected: boolean;
    orphanCount: number;
    unmappedRequirementsCount: number;
  };
}

export async function fetchHealthDiagnostics(force: boolean = false): Promise<HealthReport> {
  const res = await fetch(`/api/health/diagnostics${force ? '?force=true' : ''}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch diagnostics: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function executeHealthRemediation(
  action: string,
  target?: string
): Promise<{ success: boolean; message: string }> {
  const res = await fetch('/api/health/remediate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, target }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Remediation request failed');
  }
  return res.json();
}
