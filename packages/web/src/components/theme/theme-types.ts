export type AppTheme = 'cyberpunk' | 'blueprint' | 'obsidian' | 'paper' | 'terminal' | 'wipeout';

export interface ThemeDefinition {
  id: AppTheme;
  name: string;
  description: string;
  previewColor: string; // Background canvas preview
  accentColor: string;  // Accent highlight preview
  surfaceColor: string; // Surface preview
  isDark: boolean;
  geometry?: 'standard' | 'chamfered' | 'technical';
  fontHeadline?: string;
  fontBody?: string;
  fontMono?: string;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Pitch black neon aesthetic with vibrant cyan & electric magenta accents',
    previewColor: '#050508',
    accentColor: '#00f0ff',
    surfaceColor: '#0d0d18',
    isDark: true,
    geometry: 'standard',
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    description: 'Deep architectural drafting navy with technical cyan grid & typography',
    previewColor: '#0a192f',
    accentColor: '#64ffda',
    surfaceColor: '#112240',
    isDark: true,
    geometry: 'standard',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Dark',
    description: 'Refined slate-graphite with restrained emerald accents and sleek contrast',
    previewColor: '#0b0d13',
    accentColor: '#10b981',
    surfaceColor: '#161a23',
    isDark: true,
    geometry: 'standard',
  },
  {
    id: 'paper',
    name: 'Crisp Paper',
    description: 'High-legibility warm editorial white with crisp charcoal typography',
    previewColor: '#fcfbf7',
    accentColor: '#0284c7',
    surfaceColor: '#ffffff',
    isDark: false,
    geometry: 'standard',
  },
  {
    id: 'terminal',
    name: 'Terminal HUD',
    description: 'Retro phosphor green monochrome on CRT black with monospace accents',
    previewColor: '#0c100c',
    accentColor: '#00ff66',
    surfaceColor: '#141c14',
    isDark: true,
    geometry: 'technical',
  },
  {
    id: 'wipeout',
    name: 'Wipeout Enterprise',
    description: 'High-speed anti-gravity racing telemetry HUD with mechanical chamfered cutouts, high-contrast red accents, and technical monospace typography',
    previewColor: '#f5f6f9',
    accentColor: '#ff001e',
    surfaceColor: '#ffffff',
    isDark: false,
    geometry: 'chamfered',
    fontHeadline: 'Barlow Condensed',
    fontBody: 'Rajdhani',
    fontMono: 'Share Tech Mono',
  },
];

export const VALID_THEMES: ReadonlySet<string> = new Set<AppTheme>([
  'cyberpunk',
  'blueprint',
  'obsidian',
  'paper',
  'terminal',
  'wipeout',
]);

export function isValidTheme(theme: unknown): theme is AppTheme {
  return typeof theme === 'string' && VALID_THEMES.has(theme);
}
