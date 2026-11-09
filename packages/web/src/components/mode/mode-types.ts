export type UXMode = 'operate' | 'read';

export interface UXModeDefinition {
  id: UXMode;
  label: string;
  description: string;
  density: 'compact' | 'comfortable';
}

export const UX_MODES: UXModeDefinition[] = [
  {
    id: 'operate',
    label: 'Operate',
    description: 'High information density, compact layout, and prominent metrics for tactical execution triage',
    density: 'compact',
  },
  {
    id: 'read',
    label: 'Read',
    description: 'Comfortable editorial line height, constrained measure (65-75ch), and relaxed chrome for prose review',
    density: 'comfortable',
  },
];

export const VALID_UX_MODES: ReadonlySet<string> = new Set<UXMode>(['operate', 'read']);

export function isValidUXMode(mode: unknown): mode is UXMode {
  return typeof mode === 'string' && VALID_UX_MODES.has(mode);
}
