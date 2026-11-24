export interface ActionFlag {
  name: string;
  description: string;
  type: 'boolean' | 'string';
  default?: any;
}

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  command: string;
  category: 'workflow' | 'quality' | 'lifecycle' | 'utility';
  isRecommended?: boolean;
  priority: number;
  availableFlags?: ActionFlag[];
}

export interface ActionRecommendationsResponse {
  recommended: ActionItem[];
  available: ActionItem[];
  timestamp: string;
  currentPhase?: string | null;
}

export async function fetchActionRecommendations(force: boolean = false): Promise<ActionRecommendationsResponse> {
  const res = await fetch(`/api/actions/recommendations${force ? '?force=true' : ''}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch recommendations: ${res.status}`);
  }
  return res.json();
}
