# Phase 18: Neon Tokyo Geometric Theme Trilogy - Context & Decisions

## 1. Overview & Decisions

Rather than a single theme, Phase 18 implements the **Tokyo Cyberpunk Geometric Theme Trilogy**:
1. **Shinjuku Midnight (`tokyo_shinjuku`)**:
   - Canvas: Pitch dark `#080811`, Surface: Deep violet `#14142b`, Accent: Hot magenta `#ff007f`, Secondary: Electric cyan `#00f5ff`, Text: `#ffffff` & `#d1d5db`.
2. **Akihabara High-Voltage (`tokyo_akihabara`)**:
   - Canvas: Pitch black `#05050a`, Surface: Dark obsidian `#0f0f18`, Accent: Electric lime `#00ff66`, Secondary: Neon purple `#9900ff`, Highlight: Cyber yellow `#ffe600`.
3. **Neo-Ginza Noir (`tokyo_ginza`)**:
   - Canvas: Charcoal `#0a0a10`, Surface: Cool slate `#161624`, Accent: Laser crimson `#ff1744`, Secondary: Ice blue `#00e5ff`.

### Japanese Telemetry Badges
- Tasteful, subtle Katakana/Kanji telemetry accents (`フェーズ` for Phase, `計画` for Plan, `状態` for Status, `完了` for Complete, `稼働` for Active) integrated into chip badges and sector indicators.
- Geometric 45-degree corner cut-outs and subtle neon illumination drop shadows complying with `THEME_GUIDELINE.md` (no unreadable contrast, WCAG AA compliance).

## 2. Requirements Mapped
- `THM-03`: Register Tokyo theme trilogy in `theme-types.ts` and `index.css`.
- `THM-04`: Geometric chamfered boxes, subtle Japanese telemetry glyphs, and neon glow borders.
- `THM-05`: ThemeSelector integration with distinct preview swatches.
- `VER-02`: WCAG AA contrast verification across all three Tokyo themes.
