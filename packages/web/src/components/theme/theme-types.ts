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
  | 'tokyo_ginza'
  | 'imperial_bridge'
  | 'sgi_irix'
  | 'dieter_rams'
  | 'scada_defense'
  | 'analog_audio'
  | 'plc_factory';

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
    description: 'Pitch black neon aesthetic with vibrant neon yellow, cyber cyan, and purple tier accents',
    previewColor: '#0a0910',
    accentColor: '#ffee00',
    surfaceColor: '#14121d',
    isDark: true,
    geometry: 'cyberpunk',
    fontHeadline: 'Space Mono',
    fontBody: 'JetBrains Mono',
    fontMono: 'JetBrains Mono',
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    description: 'Deep architectural drafting navy with technical cyan grid & precision typography',
    previewColor: '#070e1c',
    accentColor: '#38bdf8',
    surfaceColor: '#0b172a',
    isDark: true,
    geometry: 'technical',
    fontHeadline: 'Space Grotesk',
    fontBody: 'JetBrains Mono',
    fontMono: 'JetBrains Mono',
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
    fontHeadline: 'Space Grotesk',
    fontBody: 'JetBrains Mono',
    fontMono: 'JetBrains Mono',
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
    fontHeadline: 'Plus Jakarta Sans',
    fontBody: 'Plus Jakarta Sans',
    fontMono: 'JetBrains Mono',
  },
  {
    id: 'paper',
    name: 'Crisp Paper',
    description: 'High-legibility warm editorial white with Newsreader serif typography and hairline rules',
    previewColor: '#fcfbf7',
    accentColor: '#0284c7',
    surfaceColor: '#ffffff',
    isDark: false,
    geometry: 'editorial',
    fontHeadline: 'Newsreader',
    fontBody: 'Plus Jakarta Sans',
    fontMono: 'JetBrains Mono',
  },
  {
    id: 'terminal',
    name: 'Terminal HUD',
    description: 'Authentic retro phosphor green monochrome CRT monitor with scanlines and glowing display',
    previewColor: '#060907',
    accentColor: '#00ff66',
    surfaceColor: '#0a120c',
    isDark: true,
    geometry: 'crt',
    fontHeadline: 'VT323',
    fontBody: 'Chivo Mono',
    fontMono: 'VT323',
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
  {
    id: 'imperial_bridge',
    name: 'Imperial Bridge Tactical Console',
    description: 'First order command bridge with monolithic asymmetric chamfers, blood red tracks, and Orbitron typography',
    previewColor: '#08090b',
    accentColor: '#ff1e38',
    surfaceColor: '#12141a',
    isDark: true,
    geometry: 'monolithic',
    fontHeadline: 'Orbitron',
    fontBody: 'Rajdhani',
    fontMono: 'Share Tech Mono',
  },
  {
    id: 'sgi_irix',
    name: 'SGI IRIX 6.5 4Dwm',
    description: 'Classic 90s Silicon Graphics Unix workstation with Motif 3D beveled borders and amber/cyan telemetry',
    previewColor: '#2d4852',
    accentColor: '#f8cf48',
    surfaceColor: '#4a6874',
    isDark: true,
    geometry: 'motif',
    fontHeadline: 'IBM Plex Sans',
    fontBody: 'IBM Plex Sans',
    fontMono: 'Chivo Mono',
  },
  {
    id: 'dieter_rams',
    name: 'Braun / Dieter Rams Appliance',
    description: 'Less but better — soft matte beige and off-white surfaces with signal orange physical controls and clean typography',
    previewColor: '#e8e4dc',
    accentColor: '#eb8008',
    surfaceColor: '#f4f1ea',
    isDark: false,
    geometry: 'tactile',
    fontHeadline: 'Plus Jakarta Sans',
    fontBody: 'Plus Jakarta Sans',
    fontMono: 'Chivo Mono',
  },
  {
    id: 'scada_defense',
    name: 'Strategic Defense SCADA Telemetry',
    description: 'NORAD military bunker command console with radar cyan optics, DEFCON alerts, and technical telemetry',
    previewColor: '#05080c',
    accentColor: '#00e5ff',
    surfaceColor: '#0c1219',
    isDark: true,
    geometry: 'technical',
    fontHeadline: 'Chakra Petch',
    fontBody: 'Orbitron',
    fontMono: 'Share Tech Mono',
  },
  {
    id: 'analog_audio',
    name: 'Studer Analog Audio Tape Deck',
    description: 'Vintage mastering console with gunmetal faceplate, warm glowing amber bulb backlights, and serif typography',
    previewColor: '#121215',
    accentColor: '#ffaa00',
    surfaceColor: '#1b1b22',
    isDark: true,
    geometry: 'tactile',
    fontHeadline: 'Playfair Display',
    fontBody: 'Space Grotesk',
    fontMono: 'Chivo Mono',
  },
  {
    id: 'plc_factory',
    name: 'Omron Sysmac PLC Factory HMI',
    description: 'Japanese industrial factory controller with grey chassis, caution yellow warning stripes, and Teko typography',
    previewColor: '#2b2d30',
    accentColor: '#ffcc00',
    surfaceColor: '#383b40',
    isDark: true,
    geometry: 'tactile',
    fontHeadline: 'Teko',
    fontBody: 'Noto Sans JP',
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
  'imperial_bridge',
  'sgi_irix',
  'dieter_rams',
  'scada_defense',
  'analog_audio',
  'plc_factory',
]);

export interface ThemeCategory {
  id: string;
  label: string;
  themeIds: AppTheme[];
}

export const THEME_CATEGORIES: ThemeCategory[] = [
  {
    id: 'scifi_terminal',
    label: 'Sci-Fi & Terminal',
    themeIds: ['cyberpunk', 'terminal', 'imperial_bridge', 'scada_defense'],
  },
  {
    id: 'tactile_hardware',
    label: 'Tactile & Hardware',
    themeIds: ['obsidian', 'dieter_rams', 'sgi_irix', 'analog_audio', 'plc_factory'],
  },
  {
    id: 'drafting_print',
    label: 'Drafting & Print',
    themeIds: ['paper', 'blueprint', 'blueprint_cad'],
  },
  {
    id: 'racing_tokyo',
    label: 'Racing & Neo-Tokyo',
    themeIds: ['wipeout_light', 'wipeout_dark', 'tokyo_shinjuku', 'tokyo_akihabara', 'tokyo_ginza'],
  },
];

export function isValidTheme(theme: unknown): theme is AppTheme {
  return typeof theme === 'string' && VALID_THEMES.has(theme);
}

export function getThemeGeometry(theme: AppTheme): ThemeGeometryType {
  const normalizedTheme = theme === 'wipeout' ? 'wipeout_light' : theme;
  const def = THEMES.find((t) => t.id === normalizedTheme);
  return def ? def.geometry : 'standard';
}
