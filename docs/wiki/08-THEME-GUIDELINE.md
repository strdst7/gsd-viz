# Visual Themes & UI Customization Guideline

`gsd-viz` comes with 12 handcrafted visual themes designed to turn workflow planning into an aesthetic, ergonomic mission control experience.

---

## 1. Installed Theme Roster

| Theme ID | Name | Style | Key Highlights |
|----------|------|-------|----------------|
| `wipeout_light` | Wipeout Light | Anti-gravity racing HUD | Chamfered geometric cutouts, racing red accents, Web Audio telemetry sound effects |
| `wipeout_dark` | Wipeout Dark | Stealth racing telemetry | Pitch black stealth HUD with high-contrast white & red accents |
| `cyberpunk` | Cyberpunk | Pitch-black neon | Electric cyan (`#00f0ff`) & magenta accents |
| `blueprint` | Blueprint | Architectural drafting | Deep navy with technical cyan grid lines |
| `blueprint_cad` | Blueprint CAD | Mechanical drafting CAD | Crosshair calipers, 24px precision drafting grid |
| `obsidian` | Obsidian Dark | Minimalist executive dark | Slate-graphite with emerald accents |
| `paper` | Crisp Paper | Warm editorial light | Ultra-high legibility for daytime reading |
| `terminal` | Terminal HUD | Retro CRT console | Phosphor green (`#00ff66`) on scanline black |
| `tokyo_shinjuku` | Tokyo Shinjuku | Midnight violet neon | Neon magenta & cyan electric ambiance |
| `tokyo_akihabara` | Tokyo Akihabara | High-voltage electric | Acid lime & vivid purple cyber otaku aesthetic |
| `tokyo_ginza` | Tokyo Neo-Ginza | High-luxury obsidian noir | Laser crimson borders with ice-blue indicators |

---

## 2. Wipeout Geometric Cuts & Telemetry Sound

The Wipeout themes feature bespoke mechanical styling:
- **Chamfered 45° Corner Cuts**: Containers use SVG clipping paths (`WipeoutCutBox`) rather than standard rounded corners.
- **Synthesized Web Audio**: Built-in Web Audio API synthesizes telemetry blips on click, tab navigation, and HUD expansion (toggle with the `M` key).

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#1e293b', 'edgeLabelBackground':'#0f172a', 'tertiaryColor': '#0f172a'}}}%%
flowchart LR
    Action["'User Interaction (Click / Tab)'"] --> AudioCheck["'Audio Enabled? (Key M)'"]
    AudioCheck -->|"Yes"| Oscillator["'Web Audio Oscillator (Frequency Sweep)'"]
    Oscillator --> Gain["'Gain Envelope (Decay 80ms)'"]
    Gain --> Speaker["'Audio Output (Telemetry Blip)'"]
    AudioCheck -->|"No"| Silent["'Muted'"]

    style Action fill:#0f172a,stroke:#3b82f6,stroke-width:1px,color:#ffffff
    style AudioCheck fill:#1e1e2e,stroke:#f59e0b,stroke-width:1px,color:#ffffff
    style Oscillator fill:#312e81,stroke:#6366f1,stroke-width:1px,color:#ffffff
    style Gain fill:#312e81,stroke:#6366f1,stroke-width:1px,color:#ffffff
    style Speaker fill:#064e3b,stroke:#10b981,stroke-width:1px,color:#ffffff
    style Silent fill:#334155,stroke:#64748b,stroke-width:1px,color:#94a3b8
```

---

## 3. Creating a Custom Theme

Themes are defined in `packages/web/src/components/theme/theme-types.ts` and style tokens in `index.css`:

```typescript
export const MY_CUSTOM_THEME: ThemeDefinition = {
  id: 'my_theme',
  name: 'Solar Flare',
  description: 'Deep solar amber and charcoal surfaces',
  previewColor: '#120d08',
  accentColor: '#f59e0b',
  surfaceColor: '#1c150e',
  isDark: true,
  geometry: 'standard', // or 'chamfered' | 'technical'
};
```
