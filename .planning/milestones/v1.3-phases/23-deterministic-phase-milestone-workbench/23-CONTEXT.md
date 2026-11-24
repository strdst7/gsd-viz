# Phase 23 Context: Deterministic Phase & Milestone Workbench

## Goal
Provide intuitive, non-LLM UI controls on the Sidebar, Kanban board, and Macro DAG to deterministically add or insert phases via `gsd-tools` backend APIs with safety confirmation dialogs and instant reactive SSE UI updates.

## User Decisions & Preferences
1. **Interface Representation**:
   - Modal dialog triggered by `+ Add Phase` buttons on the Left Sidebar, Kanban header/columns, and Macro DAG toolbar.
2. **Capabilities**:
   - **Phase Details Input**: Title, slug (auto-generated from title), and optional goal.
   - **Position Selector**: Choice to "Append to End" (calls `gsd-tools phase add`) or "Insert At Position" (calls `gsd-tools phase insert <num> <name>`).
   - **Safety Confirmation**: Visual preview of affected files (`.planning/ROADMAP.md`) and affected phase numbering before execution.
   - **Reactive Refresh**: Triggers immediate watcher refresh via SSE, re-rendering all views in real-time.

## Architecture & Integration Points
- **Backend API**:
  - `POST /api/workbench/phase`: Accepts `{ action: 'add' | 'insert', name: string, position?: number }` and executes deterministic `gsd-tools` commands.
- **Frontend Workbench**:
  - `CreatePhaseModal.tsx`: Interactive modal with name, slug preview, position selector, and safety review.
  - Integration of `+ Add Phase` triggers in `Sidebar.tsx`, `KanbanBoard.tsx`, and `MacroGraphCanvas.tsx`.
