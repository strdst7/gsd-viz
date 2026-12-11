# Phase 37: Thematic & Morphological Framing Shell - Context

## Decisions

- **Themed Minimap Housing**:
  - `packages/web/src/components/graph/viewport/ThemedMinimapHousing.tsx`: Wraps `<GraphMinimap />` inside morphological structural primitives responding dynamically to the active `data-geometry` and theme settings.
  - Geometry Profiles:
    - `cad` (Blueprint CAD): Corner reticle calipers via `CadCrosshairs`.
    - `chamfered` (Wipeout AG-Racing): 45-degree corner polygon cuts via `ChamferCard` / `.wo-cut-box`.
    - `technical` (CRT/Terminal/SCADA): Monospace corner brackets `┌ ┘` via `HudFrame`, subtle phosphor glow border, scanline pattern.
    - `standard` (Dieter Rams / Tokyo / Clean Paper): 1px precision tactile borders, neutral badge.
- **Global Visibility Toggle & Hotkey ('M')**:
  - Integrated into `GraphToolbar.tsx` and `useProjectStore` (`showMinimap: boolean`, `toggleMinimap()`).
  - Global `keydown` listener listening for 'm' / 'M' when active element is not `input`, `textarea`, or contenteditable.
- **Audio-Tactile Feedback**:
  - Integrates existing `playTelemetrySound('switch_press')` / `playTelemetrySound('button_click')` on minimap click-to-pan and boundary recentering.
