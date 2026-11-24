# Tactical Systems Design System (TSDS)
### Galactic Empire & First Order Naval Command Consoles
**Standard Reference Specification: TSDS-REV-2026.11**  
**Classification: High Command Technical Manual (Imperial Navy & First Order Bridge Operations)**

---

## 1. Executive Summary & Philosophy

The Tactical Systems Design System (TSDS) codifies the visual language, ergonomics, physical chassis geometry, vector display semantics, and audio telemetry for primary starship bridge consoles across two dominant eras of galactic naval supremacy:

1. **Galactic Empire Tactical Console (Classic Trilogy: *ESB* / *ROTJ*)**: Industrial, physical, CRT raster-vector hybrid, mechanical toggle tactile interfaces, utilitarian dark metal housing, high-intensity crimson CRT output, and multi-color indicator switchboards.
2. **First Order Tactical Console (*The Last Jedi* / Sequel Era)**: Stark high-contrast minimalist brutalism, ultra-heavy chamfered geometric framing, dual-screen radar/sensor arrays, recessed luminescent lightbars, and bifurcated environmental modes (**Dark Red Alert Mode** and **Light White Contrast Mode**).

### Core Design Tenets
- **Tactical Immediacy**: Every vector glyph, tick mark, and radar sweep serves an operational purpose. Critical targeting data must be identifiable within 100 milliseconds.
- **Physicality & Weight**: UI elements mimic physical stamped steel panels, recessed cathode bays, bolt mounts, and illuminated mechanical pushblocks.
- **High-Dynamic Vector Contrast**: Backgrounds stay deep into obsidian blacks (`#030305` to `#090a0d`), allowing monochromatic white or high-intensity crimson vectors to cut through without visual muddying.
- **Acoustic Feedback**: Visual changes are accompanied by synthesized analog relays, resonant bleeps, and battle klaxons.

---

## 2. Global Typography

Both design paradigms utilize strict monospaced and angular industrial sans-serif typefaces to simulate vintage vector font ROMs and bridge CRT characters.

### 2.1 Font Families

| Role | Font Family | Fallback | Weights | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display / Headers** | `Orbitron` | `sans-serif` | 700 (Bold), 900 (Black) | Module Titles, System Identifiers, Target Hardpoint Names |
| **Tactical Body / Labels** | `Rajdhani` | `sans-serif` | 500 (Medium), 600 (Semi), 700 (Bold) | Descriptions, Sub-panel Labels, Navigation Coordinates |
| **Telemetry / Data Streams** | `Share Tech Mono` | `monospace` | 400 (Regular) | Coordinates, Vector Angles, Frequency Streams, Barcodes |

### 2.2 Typographic Hierarchy

- **Console Serial / Primary Designation**: `Orbitron`, `14px - 16px`, uppercase, letter-spacing `0.15em`, weight 900.
- **Sub-system Headers**: `Orbitron`, `11px - 12px`, uppercase, letter-spacing `0.1em`, weight 700.
- **Telemetry Readouts & Stream Values**: `Share Tech Mono`, `10px - 11px`, tabular digits, uppercase, letter-spacing `0.05em`.
- **Micro Tags & Axis Indicators**: `Share Tech Mono`, `8px - 9px`, weight 400, opacity `0.65 - 0.85`.
- **Aurebesh Glyph Badges**: Monospace symbols formatted into bracketed strings (e.g., `[ r00 - r0 ]`, `[ 00147.01 ]`).

---

## 3. Design System A: Imperial Bridge Tactical Console (*ROTJ / ESB*)

Directly derived from the Kuat Drive Yards bridge consoles seen aboard Imperial-class Star Destroyers and the Second Death Star battle pit.

### 3.1 Color Palette

```
+---------------------------------------------------------------------------------+
|                               IMPERIAL PALETTE                                  |
|                                                                                 |
|  [ #040507 ]      [ #12141a ]      [ #ff1e38 ]      [ #3fe0d0 ]     [ #ff9f1c ] |
|  Void Base        Console Slate    Imperial Crimson Indicator Cyan  Alert Amber |
+---------------------------------------------------------------------------------+
```

| Token Name | Hex Code | RGB | Glow / Shadow | Functional Application |
| :--- | :--- | :--- | :--- | :--- |
| `--empire-black` | `#08090b` | `8, 9, 11` | — | Deep background of CRT displays and recessed bays |
| `--console-bezel` | `#12141a` | `18, 20, 26` | Inset highlights | Main exterior chassis and mounting plates |
| `--console-border` | `#222632` | `34, 38, 50` | `inset 0 1px 0 rgba(255,255,255,0.1)` | Structural seams, divider tracks |
| `--empire-red` | `#ff1e38` | `255, 30, 56` | `0 0 10px rgba(255, 30, 56, 0.7)` | Primary tactical vector lines, wireframes, active warnings |
| `--empire-red-dim` | `#7a0b16` | `122, 11, 22` | — | Inactive bar gauge segments, passive tracking lines |
| `--indicator-cyan` | `#3fe0d0` | `63, 224, 208` | `0 0 8px rgba(63, 224, 208, 0.8)` | Shield status, hyperspace telemetry, data confirmations |
| `--indicator-amber`| `#ff9f1c` | `255, 159, 28` | `0 0 8px rgba(255, 159, 28, 0.8)` | Sub-system warnings, reactor heat indicators |
| `--imperial-white` | `#e6ebf0` | `230, 235, 240`| `0 0 4px rgba(255, 255, 255, 0.6)` | Numeric typography, primary text readouts |

### 3.2 Chassis & Geometry

- **Chassis Polygon Cut**: Asymmetric hexagonal chamfer:
  $$\text{clip-path: polygon}(40\text{px } 0\%, 100\% 0\%, 100\% \text{ calc}(100\% - 25\text{px}), \text{calc}(100\% - 25\text{px}) 100\%, 0\% 100\%, 0\% 40\text{px})$$
- **Physical Mounts**: Countersunk hex bolt heads ($12\text{px} \times 12\text{px}$) placed in opposing corners with a single $45^\circ$ rotated dark groove.
- **Divider Track Tickers**: Repeating glyph strings:
  - Chevrons: `▲▼▲▼▲▼` with a $2\text{px}$ letter-spacing.
  - Coordinate Ring: `▷──○──◁` with an internal glowing node.

### 3.3 Components

#### A. Segmented Vertical Power Bargraph (Left Wing)
- **Container**: Tapered trapezoid cutout angled towards the primary display.
- **Resolution**: 28 discrete rectangular segments ($6\text{px}$ height, $1\text{px}$ margin).
- **Fluctuation Behavior**: Segments dynamically illuminate from bottom to top depending on hyperdrive core output ($88\% - 94\%$).
- **Color Grading**: Base 1–22 active segments render in `#ff1e38` with glowing box-shadow; segments 23–28 render in `#321319` (unpowered reserve).

#### B. Star Destroyer Interactive Tactical Vector Screen (Center Display)
- **Grid Structure**: Concentric polar coordinate rings with radius values $r = 50\text{px}, 110\text{px}, 160\text{px}$ rendered at $0.75\text{px}$ stroke width with `stroke-dasharray: 4,4`.
- **Radar Sector Sweep**: Continuous $360^\circ$ linear rotation ($6.0\text{s}$ period) with a $35^\circ$ radial translucent trail (`rgba(255, 30, 56, 0.12)`).
- **Hardpoint Target Nodes**: Circular vector targets featuring an animated outer ping ring and solid core.
  - *Deflector Domes*: `#3fe0d0` (Cyan)
  - *Command Bridge Tower*: `#ff1e38` (Crimson)
  - *Ventral Launch Hangar*: `#ff9f1c` (Amber)
  - *Ion Engine Thrusters*: `#3fe0d0` (Cyan)
- **Target Callout Box**: Offset floating container with $2\text{px}$ `#ff1e38` solid border, dark obsidian backdrop (`#12141c`), showing subsystem integrity, vulnerability level, and sector tags.

#### C. Imperial Push-button Keypad (Right Pod)
- **Keypad Matrix**: 3-column $\times$ 4-row grid.
- **Physical Style**: $28\text{px}$ height, $1\text{px}$ border in `#32384a`, background `#1a1e28`.
- **States**:
  - `Hover`: Border changes to `#ff1e38`, box-shadow `0 0 8px rgba(255, 30, 56, 0.4)`.
  - `Active/Pressed`: Inverts to background `#ff1e38`, font color `#000000`, scale transform $0.97$.

---

## 4. Design System B: First Order Bridge Tactical Console (*The Last Jedi*)

Directly derived from the Mega-class Star Dreadnought *Supremacy* command pits and bridge stations seen in *Star Wars: The Last Jedi*. Characterized by massive structural framing borders and dual synchronized vector CRTs.

```
+-----------------------------------------------------------------------------------------+
|                              FIRST ORDER DUAL MODES                                     |
|                                                                                         |
|  DARK RED BORDER MODE (Supremacy Battle Pit)      LIGHT WHITE BORDER MODE (Finalizer)   |
|  - Border: #ff122b (Heavy Crimson Glow)          - Border: #f0f4f8 (Stark White Bezel) |
|  - Chassis: #140306 (Deep Burgundy/Black)        - Chassis: #0c0e12 (Obsidian Slate)   |
|  - Screen Wireframe: White on Black              - Screen Wireframe: White on Black    |
+-----------------------------------------------------------------------------------------+
```

### 4.1 Theme Token Specifications

| Parameter | Dark Red Border Mode (Default) | Light White Border Mode | Purpose |
| :--- | :--- | :--- | :--- |
| `--theme-border-color` | `#ff122b` | `#f0f4f8` | Massive $4\text{px}$ perimeter border & bay surrounds |
| `--theme-border-glow` | `rgba(255, 18, 43, 0.65)` | `rgba(240, 244, 248, 0.55)` | Halo illumination on exterior casing |
| `--theme-chassis-bg` | `#140306` | `#0c0e12` | Main sloped console structural plate |
| `--theme-screen-bg` | `#07070a` | `#030406` | Interior monitor canvas surface |
| `--theme-panel-bg` | `#180509` | `#12151b` | Secondary control shelf backdrop |
| `--theme-accent-highlight`| `#ff2b45` | `#ffffff` | Primary button hover fills & LED pings |
| `--theme-slot-border` | `#ff122b` | `#e2e8f0` | Chamfered top bezel indentation trims |

### 4.2 Chassis & Multi-Bay Geometry

- **Heavy Structural Borders**: The entire console perimeter is encased in a solid $4\text{px}$ border with sharp $2\text{px}$ rounded corners.
- **Top Inset Slot Hood**: A continuous stepped channel containing recessed rectangular ventilation/telemetry slots with mini pill lights (`CYAN`, `CRIMSON`, `AMBER`, `WHITE`).
- **Dividing Center Column**: A vertical separator measuring $24\text{px} - 32\text{px}$ wide that physically separates the Left and Right CRT bays, housing an 8-stage vertical indicator stack:
  - LED 1 & 2: Steady White (`#ffffff`)
  - LED 3: Cyan Data Link (`#3fe0d0`)
  - LED 4: Alert Crimson Pulse (`#ff122b` with continuous ping)
  - LED 5: Steady Crimson (`#ff122b`)
  - LED 6: Amber Warning (`#ff9f1c`)
  - LED 7: Auxiliary White (`#ffffff`)
  - LED 8: Sublight Status Crimson (`#ff122b`)

### 4.3 Display Components

#### A. Left Bay: Octagonal Radar Emitter & Oscillating Cone
- **Octagonal Radar Hub**: Centered at coordinate $(x=90, y=85)$, an 8-sided concentric polygonal vector hub with step-down nested geometries:
  $$\text{Outer Diameter} = 96\text{px}, \quad \text{Middle Dash Ring} = 72\text{px}, \quad \text{Inner Core Ring} = 44\text{px}$$
- **Oscillating Radar Cone**:
  - Sweeps between $-35^\circ$ and $+38^\circ$ using an ease-in-out timing function over $4.2\text{s}$ (configurable to $2.4\text{s}$ at $1.8\times$ velocity).
  - Rendered with semi-transparent white scan volume fill (`rgba(255, 255, 255, 0.22)`) and hatched interior range markers.
- **Target Intercept Trajectory**: Crosshair node with a 45-degree projected vector trajectory line leading to an arrow heading indicator.
- **Screen Corner Brackets**: $12\text{px} \times 12\text{px}$ white corner framing ticks ($2\text{px}$ stroke width) at every screen boundary.

#### B. Right Bay: Concentric Gyroscopic Target Reticles
- **Dual Tracking Decks**:
  - *Upper Deck*: Gyro ring at $y = 75\text{px}$, rotating clockwise ($18\text{s}$ cycle), displaying center Aurebesh glyph `OK`. Flanked by dual satellite target rings at $x = 180\text{px}$ and $x = 230\text{px}$.
  - *Lower Deck*: Gyro ring at $y = 225\text{px}$, rotating counter-clockwise ($12\text{s}$ cycle), displaying center designation glyph `77`. Flanked by dual satellite target rings.
- **Horizontal Tracking Guide Rails**: Three parallel guideline tracks running across the display with vertical calibration tick intervals spaced every $40\text{px}$.
- **Right Emitter Basket**: Complex web matrix radiating from an asymmetrical multi-layered polygon structure.
- **Oscilloscope Waveform**: Mid-plane path rendering active continuous wave flow via dashed stroke animation.

#### C. Lower Tiered Control Shelf
- **Lightbar Pill Banks**: 4 discrete banks containing combinations of long and short capsule LEDs.
  - Capsules have an inner glow and high-contrast edges (`box-shadow: 0 0 8px currentColor`).
- **Tactical Switch Buttons**: Monospaced rectangular control triggers featuring $1.5\text{px}$ border tracking the active theme color (`--theme-border-color`).
  - `Hover/Active`: Instant inverted fill (`background: var(--theme-border-color)`), text transforms to pure black (`#000000`).

---

## 5. Micro-Interactions & Animation Specifications

```
+------------------------------------------------------------------------------------+
|                               TIMING & EASING CURVES                               |
|                                                                                    |
|  Action Buttons:      cubic-bezier(0.16, 1, 0.3, 1)    [ 140ms ]                   |
|  Radar Sweep Cone:    cubic-bezier(0.45, 0, 0.55, 1)    [ 4200ms Oscillating ]     |
|  Target Gyros:        linear                           [ 12s - 18s Continuous ]   |
|  Red Alert Strobe:    ease-in-out                      [ 1200ms Periodic ]         |
+------------------------------------------------------------------------------------+
```

### 5.1 Animation Keyframe Reference

#### 1. Radar Oscillating Cone
```css
@keyframes radar-cone-sweep {
  0%   { transform: rotate(-35deg); }
  50%  { transform: rotate(38deg); }
  100% { transform: rotate(-35deg); }
}
```

#### 2. Gyroscope Reticle Spinners
```css
@keyframes spin-cw {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}
@keyframes spin-ccw {
  from { transform: rotate(0deg); }
  to   { transform: rotate(-360deg); }
}
```

#### 3. Red Alert Chassis Strobe
```css
@keyframes red-alert-pulse {
  0%, 100% {
    box-shadow: inset 0 0 45px rgba(255, 18, 43, 0.2), 0 0 25px rgba(255, 18, 43, 0.3);
    border-color: #282d3c;
  }
  50% {
    box-shadow: inset 0 0 100px rgba(255, 18, 43, 0.6), 0 0 50px rgba(255, 18, 43, 0.7);
    border-color: #ff122b;
  }
}
```

#### 4. CRT Phosphor Scanline Raster
The CRT effect utilizes a layered pseudo-element overlay with horizontal micro-lines:
$$\text{background-size: } 100\% \text{ } 3\text{px}, \quad 6\text{px } 100\%$$
Combined with an RGB pixel offset (`rgba(255, 0, 0, 0.04)` to `rgba(0, 255, 0, 0.01)`).

---

## 6. Synthesized Audio Engine (Web Audio API)

Consoles do not utilize external audio files; all acoustics are synthesized procedurally via pure oscillator nodes to maintain zero asset latency.

### 6.1 Acoustic Profiles

| Sound Event | Oscillator Type | Base Freq ($f_0$) | Modulation / Ramp | Duration | Gain Profile |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Terminal Key Beep** | `triangle` | $1200\text{ Hz}$ | Steps to $1600\text{ Hz}$ at $t = +0.04\text{s}$ | $80\text{ ms}$ | Linear ramp to $0.001$ |
| **Relay Mechanical Click** | `square` | $520\text{ Hz}$ | Steady | $35\text{ ms}$ | Exponential drop from $0.15$ |
| **Radar Target Lock** | `sawtooth` | $320\text{ Hz}$ | Exponential upward sweep to $840\text{ Hz}$ | $160\text{ ms}$ | Peak $0.18$, fast decay |
| **Battle Klaxon Alarm** | `sawtooth` | $900\text{ Hz}$ | Linear pitch drop to $500\text{ Hz}$ | $380\text{ ms}$ | Resonant pulse, repeats every $1.1\text{s}$ |

---

## 7. Comparative Implementation Matrix

| Design Attribute | Galactic Empire Console (*ROTJ*) | First Order Console (*TLJ* Dark Red) | First Order Console (*TLJ* Light White) |
| :--- | :--- | :--- | :--- |
| **Era Anchor** | Battle of Endor / Death Star II | *Supremacy* Command Pit | *Finalizer* Navigation Deck |
| **Framing Border** | $3\text{px}$ Slate/Gunmetal with screw mounts | $4\text{px}$ Heavy Crimson Glow (`#ff122b`) | $4\text{px}$ Heavy White Chamfer (`#f0f4f8`) |
| **Chassis Color** | Gradient Slate (`#181b22` $\to$ `#0d0f14`) | Deep Burgundy Obsidian (`#140306`) | Stark Charcoal Slate (`#0c0e12`) |
| **Screen CRT Type** | Single Monolithic Crimson Raster | Dual Separated Displays (Radar + Reticle) | Dual Separated Displays (Radar + Reticle) |
| **Vector Color** | Pure Crimson (`#ff1e38`) with Cyan tags | High-Contrast White (`#ffffff`) on Black | High-Contrast White (`#ffffff`) on Black |
| **Telemetry Format** | Vertical Tapered Segmented Bargraphs | Horizontal Segmented Capsule Lightbars | Horizontal Segmented Capsule Lightbars |
| **Divider Elements** | `▲▼▲▼▲▼` Chevrons & `▷──○──◁` Trackers | Vertical 8-LED Pillar + Chamfered Slots | Vertical 8-LED Pillar + Chamfered Slots |
| **Interaction Focus**| Clickable Subsystem Hardpoint Nodes | Manual Coordinate Radar Ping + Reticle Gyros | Manual Coordinate Radar Ping + Reticle Gyros |

---

## 8. Compliance & Operational Guidelines

1. **Aurebesh and Alphanumeric Consistency**: All operational data strings must strictly adhere to uppercase monospaced conventions with brackets: `[ SYSTEM_TAG ]`.
2. **Monochrome Screen Integrity**: Screen interiors must remain high-contrast monochrome (white vectors on obsidian black). Color is reserved for status LEDs, housing borders, and critical alarm alerts.
3. **Responsive Degradation**: On mobile viewports ($\le 768\text{px}$), the dual bays break into vertical stacks, the center LED pillar is hidden, and minimum tap targets remain $\ge 38\text{px}$ to preserve tactile button ergonomics.