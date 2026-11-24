export type AppTheme =
  | 'cyberpunk'
  | 'blueprint'
  | 'blueprint_cad'
  | 'obsidian'
  | 'paper'
  | 'terminal'
  | 'wipeout'
  | 'wipeout_light'
  | 'wipeout_dark'
  | 'tokyo_shinjuku'
  | 'tokyo_akihabara'
  | 'tokyo_ginza';

export type ThemeGeometryType =
  | 'standard'
  | 'chamfered'
  | 'technical'
  | 'cad'
  | 'crt'
  | 'cyberpunk'
  | 'editorial'
  | 'motif'
  | 'monolithic'
  | 'tactile';

export interface ThemeDefinition {
  id: AppTheme;
  name: string;
  description: string;
  previewColor: string; // Background canvas preview
  accentColor: string;  // Accent highlight preview
  surfaceColor: string; // Surface preview
  isDark: boolean;
  geometry: ThemeGeometryType;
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
    geometry: 'cyberpunk',
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    description: 'Deep architectural drafting navy with technical cyan grid & typography',
    previewColor: '#0a192f',
    accentColor: '#64ffda',
    surfaceColor: '#112240',
    isDark: true,
    geometry: 'technical',
  },
  {
    id: 'blueprint_cad',
    name: 'Architectural Blueprint CAD',
    description: 'Precision drafting CAD with technical navy, 24px grid, cyan accents, and crosshair calipers',
    previewColor: '#081220',
    accentColor: '#64ffda',
    surfaceColor: '#0d223a',
    isDark: true,
    geometry: 'cad',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Dark',
    description: 'Refined slate-graphite with restrained emerald accents and sleek contrast',
    previewColor: '#0b0d13',
    accentColor: '#10b981',
    surfaceColor: '#161a23',
    isDark: true,
    geometry: 'tactile',
  },
  {
    id: 'paper',
    name: 'Crisp Paper',
    description: 'High-legibility warm editorial white with crisp charcoal typography',
    previewColor: '#fcfbf7',
    accentColor: '#0284c7',
    surfaceColor: '#ffffff',
    isDark: false,
    geometry: 'editorial',
  },
  {
    id: 'terminal',
    name: 'Terminal HUD',
    description: 'Retro phosphor green monochrome on CRT black with monospace accents',
    previewColor: '#0c100c',
    accentColor: '#00ff66',
    surfaceColor: '#141c14',
    isDark: true,
    geometry: 'crt',
  },
  {
    id: 'wipeout_light',
    name: 'Wipeout Light',
    description: 'High-speed anti-gravity racing telemetry HUD with mechanical chamfered cutouts, high-contrast red accents, and crisp light styling',
    previewColor: '#f5f6f9',
    accentColor: '#ff001e',
    surfaceColor: '#ffffff',
    isDark: false,
    geometry: 'chamfered',
    fontHeadline: 'Barlow Condensed',
    fontBody: 'Rajdhani',
    fontMono: 'Share Tech Mono',
  },
  {
    id: 'wipeout_dark',
    name: 'Wipeout Dark',
    description: 'Inverted stealth anti-gravity racing HUD with pitch black canvas, crisp white borders, and vibrant red telemetry accents',
    previewColor: '#0b0c10',
    accentColor: '#ff001e',
    surfaceColor: '#12141a',
    isDark: true,
    geometry: 'chamfered',
    fontHeadline: 'Barlow Condensed',
    fontBody: 'Rajdhani',
    fontMono: 'Share Tech Mono',
  },
  {
    id: 'tokyo_shinjuku',
    name: 'Tokyo Shinjuku Midnight',
    description: 'Deep midnight violet cyberpunk canvas with hot magenta and electric cyan neon radiance',
    previewColor: '#080811',
    accentColor: '#ff007f',
    surfaceColor: '#14142b',
    isDark: true,
    geometry: 'chamfered',
    fontHeadline: 'Barlow Condensed',
    fontBody: 'Rajdhani',
    fontMono: 'Share Tech Mono',
  },
  {
    id: 'tokyo_akihabara',
    name: 'Tokyo Akihabara High-Voltage',
    description: 'Electric otaku grid with high-voltage neon lime, vibrant cyber purple, and yellow diagnostics',
    previewColor: '#05050a',
    accentColor: '#00ff66',
    surfaceColor: '#0f0f18',
    isDark: true,
    geometry: 'chamfered',
    fontHeadline: 'Barlow Condensed',
    fontBody: 'Rajdhani',
    fontMono: 'Share Tech Mono',
  },
  {
    id: 'tokyo_ginza',
    name: 'Tokyo Neo-Ginza Noir',
    description: 'Ultra-luxurious dark obsidian surfaces, razor-sharp laser crimson borders, and ice blue illumination',
    previewColor: '#0a0a10',
    accentColor: '#ff1744',
    surfaceColor: '#161624',
    isDark: true,
    geometry: 'chamfered',
    fontHeadline: 'Barlow Condensed',
    fontBody: 'Rajdhani',
    fontMono: 'Share Tech Mono',
  },
];

export const VALID_THEMES: ReadonlySet<string> = new Set<string>([
  'cyberpunk',
  'blueprint',
  'blueprint_cad',
  'obsidian',
  'paper',
  'terminal',
  'wipeout',
  'wipeout_light',
  'wipeout_dark',
  'tokyo_shinjuku',
  'tokyo_akihabara',
  'tokyo_ginza',
]);

export function isValidTheme(theme: unknown): theme is AppTheme {
  return typeof theme === 'string' && VALID_THEMES.has(theme);
}

export function getThemeGeometry(theme: AppTheme): ThemeGeometryType {
  const normalizedTheme = theme === 'wipeout' ? 'wipeout_light' : theme;
  const def = THEMES.find((t) => t.id === normalizedTheme);
  return def ? def.geometry : 'standard';
}
