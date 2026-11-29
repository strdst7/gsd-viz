# Phase 40: Macro DAG Topology & Visual Realization Engine — Context & Decisions

## Overview
Phase 40 overhauls the Macro DAG from a vertically squished, 0-edge dislocated line into an authentic whole-project topological flowchart. It adds synthetic fallback edges when plans lack explicit `depends_on`, and upgrades nodes into high-contrast rectangular Phase/Milestone HUD cards with progress metrics and status indicators.

## User & Architecture Decisions

### 1. Implicit Topology Edge Synthesis
- **Decision:** **Wave-Aware & Sequential Fallback**.
- If plans declare explicit `depends_on`, those edges take highest precedence.
- If a phase or milestone has no explicit cross-phase edges, synthesize:
  1. Internal wave sequence: Plan Wave $W \to W+1$.
  2. Phase sequence: Terminal plans of Phase $N \to$ Initial plans of Phase $N+1$ (or phase-level macro node links).
  3. Milestone transitions: Final phase of Milestone $M \to$ First phase of Milestone $M+1$.
- Guarantees 0-edge graphs become impossible. Dagre and Concentric layouts receive valid directed acyclic graphs and layout nodes horizontally/hierarchically with clean rank separation.

### 2. Visual Realization: Thematic Phase & Milestone Cards
- **Decision:** **Thematic Phase & Milestone Cards**.
- Replace small circular dot rendering with legible rectangular HUD cards ($220 \times 74$ px):
  - Phase number badge (e.g. `P34`)
  - Truncated phase title / objective
  - Progress bar & completion ratio (e.g. `2/2 plans (100%)`)
  - Status color glow (Emerald for complete, Cyan for in-progress, Slate for planned, Rose for blocked)
  - Morphological tokens (`radius`, `strokeWidth`, adaptive theme colors).

### 3. Layout Separation & Spacing
- Update Dagre configuration:
  - `rankdir: 'LR'` (Left-to-Right progression)
  - `ranksep: 80` (Clear horizontal wave separation)
  - `nodesep: 40` (Sufficient vertical clearance between parallel phases/plans)

## Requirements Mapping
- **REQ-MDAG-01**: Implicit topological edge synthesis in `g6-adapter.ts`.
- **REQ-MDAG-02**: Thematic rectangular card node styling in G6.
- **REQ-MDAG-03**: Thematic milestone/combo container styling.
- **REQ-MDAG-04**: Enhanced layout parameters and rank separation.
