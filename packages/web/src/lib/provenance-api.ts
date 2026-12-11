export type HarnessType =
  | 'antigravity'
  | 'opencode'
  | 'claude'
  | 'pi'
  | 'ilmucode'
  | 'codex'
  | 'cursor'
  | 'windsurf'
  | 'manual';

export interface ProvenanceEvent {
  hash: string;
  shortHash: string;
  author: string;
  date: string;
  subject: string;
  harness: HarnessType;
  confidence: 'high' | 'medium' | 'inferred';
  phase?: string | null;
  milestone?: string | null;
}

export interface ProvenanceFeedResponse {
  events: ProvenanceEvent[];
  harnessStats: Record<HarnessType, number>;
  totalCommits: number;
  timestamp: string;
}

export async function fetchProvenanceFeed(force: boolean = false): Promise<ProvenanceFeedResponse> {
  const res = await fetch(`/api/provenance/feed${force ? '?force=true' : ''}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch provenance feed: ${res.status}`);
  }
  return res.json();
}
