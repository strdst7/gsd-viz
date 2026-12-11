export interface MutatePhaseParams {
  action: 'add' | 'insert';
  name: string;
  position?: number;
}

export interface MutatePhaseResponse {
  success: boolean;
  message: string;
  phaseNumber?: string | number;
  output?: string;
}

export async function mutatePhase(params: MutatePhaseParams): Promise<MutatePhaseResponse> {
  const res = await fetch('/api/workbench/phase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Failed to execute phase operation');
  }
  return data;
}
