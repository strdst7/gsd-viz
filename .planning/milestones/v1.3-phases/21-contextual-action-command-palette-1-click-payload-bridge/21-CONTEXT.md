# Phase 21 Context: Contextual Action Command Palette & 1-Click Payload Bridge

## Goal
Transform the search palette into a unified Search & Action Command Center. Deliver real-time recommendations powered by `gsd-tools smart-entry` and current phase lifecycle, enabling 1-click clipboard copying of exact slash commands and formatted prompt payloads with customizable flags, visual toast confirmation, and synthwave audio feedback.

## User Decisions & Preferences
1. **Palette Integration**:
   - Upgrade the existing `[Ctrl+K]` / `[Cmd+K]` search palette into a dual Search & Action Dispatch launcher.
   - Retain full search capabilities (phases, plans, requirements) while adding an "Actions & Commands" section with high-priority contextual recommendations.
2. **Action Capabilities**:
   - **Smart Suggestions**: Ranked top recommendations based on `gsd-tools smart-entry` output and current phase status (e.g. if Phase 21 has no plans, suggest `/gsd-plan-phase 21`).
   - **1-Click Copy**: Clicking or pressing Enter copies the ready-to-run slash command directly to clipboard.
   - **Payload Customizer / Preview**: Option to inspect and customize flags (e.g. `--interactive`, `--from`, `--to`, `--converge`) before copying.
   - **Telemetry Confirmation**: Visual toast notice and synthwave audio cue (`click`/`phase`) confirming prompt payload is ready to paste into Antigravity, OpenCode, Pi, etc.

## Technical Architecture
- **Backend API**:
  - `GET /api/actions/recommendations`: Invokes `gsd-tools smart-entry`, parses active roadmap/state, and returns typed recommendations with command templates and descriptions.
- **Frontend Palette**:
  - `CommandPalette.tsx`: Extended with an "Actions" mode / section, smart recommendation chips, and keyboard navigation.
  - `PayloadPreviewModal.tsx`: Flag customization dialog for advanced prompt generation.
  - Sound feedback via `playTelemetrySound('nav' | 'click' | 'victory')`.
