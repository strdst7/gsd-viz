---
phase: 01-core-e2e-walking-skeleton
plan: 03
subsystem: web
tags:
  - react19
  - vite6
  - tailwindcss4
  - zustand
  - sse
  - lucide-react
dependency_graph:
  requires:
    - 01-01
    - 01-02
  provides:
    - Vite 6 + React 19 single-page application shell in packages/web
    - Zustand project store with incremental streaming patch support
    - Resilient useSSE hook with exponential backoff and telemetry states
    - Header with workspace path sanitizer and pulsing connection badge
    - Sidebar navigation rail with status badges
    - PhaseDashboard displaying metrics, goals, requirements, and plan cards
    - PlanCard with checklist progress and DocumentDrawer inspection trigger
  affects:
    - 01-04
    - 02-01
tech_stack:
  added:
    - react@19
    - react-dom@19
    - vite@6
    - tailwindcss@4
    - "@tailwindcss/vite"
    - zustand
    - lucide-react
    - clsx
    - tailwind-merge
  patterns:
    - Reactive SSE event stream consumption with monotonic event sequence checking
    - High-density dark-themed HUD layout with Tailwind CSS v4
    - Decoupled client state store with selective patching (phases/plans)
key_files:
  created:
    - packages/web/package.json
    - packages/web/tsconfig.json
    - packages/web/vite.config.ts
    - packages/web/index.html
    - packages/web/src/index.css
    - packages/web/src/main.tsx
    - packages/web/src/App.tsx
    - packages/web/src/lib/utils.ts
    - packages/web/src/store/project-store.ts
    - packages/web/src/hooks/use-sse.ts
    - packages/web/src/components/layout/Header.tsx
    - packages/web/src/components/layout/Sidebar.tsx
    - packages/web/src/components/dashboard/PhaseDashboard.tsx
    - packages/web/src/components/dashboard/PlanCard.tsx
    - packages/web/src/components/drawer/DocumentDrawer.tsx
    - packages/web/test/store.test.ts
decisions:
  - "Configured Vite 6 with @tailwindcss/vite for Tailwind CSS v4 styling without legacy PostCSS config."
  - "Configured dev proxy in vite.config.ts forwarding /api requests directly to Fastify port 3001."
  - "Implemented useSSE hook with automatic reconnect exponential backoff (1s-10s) and monotonic sequence ID verification."
  - "Sanitized workspace directory in Header to protect sensitive system path segments while providing immediate context."
metrics:
  duration: 8m
  completed_date: "2026-11-10"
status: complete
actuals:
  tokens: 38000
  tasks: 3
  commits: 3
---

# Phase 1 Plan 03: Web Client Shell & Real-Time Dashboard Summary

Vite 6 + React 19 single-page application shell (`packages/web`) featuring Tailwind CSS v4 styling, Zustand state management, real-time SSE telemetry connection badge, navigation rail, and active phase plan dashboard (fulfilling **UI-01**).

## What Was Built

1. **Vite 6 + React 19 Application Setup (`packages/web`)**:
   - Initialized React 19 SPA with TypeScript bundler resolution.
   - Configured Tailwind CSS v4 with `@tailwindcss/vite` and `@import "tailwindcss";`.
   - Added Vite server proxy forwarding `/api` and `/api/events` to `http://localhost:3001`.
   - Setup dense dark HUD styles with custom scrollbars.

2. **Zustand State Store & Resilient SSE Client Hook (`project-store.ts`, `use-sse.ts`)**:
   - `useProjectStore`: Manages project snapshot, selected phase ID, active document preview path, drawer open/close, and connection state (`connecting` | `connected` | `reconnecting` | `disconnected`).
   - `useSSE`: Subscribes to `/api/events`, handles initial `STATE_SNAPSHOT` hydration, filters out duplicate/out-of-order events using monotonic sequence IDs, applies targeted `PHASE_UPDATED` and `PLAN_UPDATED` state mutations, and executes exponential backoff reconnection.

3. **High-Density Shell Layout & Components**:
   - `Header.tsx`: Shows project title ("gsd-viz"), sanitized workspace path, and real-time pulsing connection badge (Emerald pulsing for Live Stream, Amber pulsing for Reconnecting, Rose for Offline).
   - `Sidebar.tsx`: Left navigation rail presenting milestones and phase cards with status badges (`completed`, `in-progress`, `planned`, `blocked`) and plan completion counters.
   - `PhaseDashboard.tsx`: Main view displaying active phase title, status, goal, requirement tags, plan/task completion metrics, progress bar, and grid of plan cards.
   - `PlanCard.tsx`: Displays plan number, wave badge, requirements tags, task list with icons (`auto`, `tracer`, `checkpoint`), progress indicator, and "Inspect Spec" button.
   - `DocumentDrawer.tsx`: Slide-over inspector panel previewing plan and spec documents.

## Deviations from Plan

### Auto-fixed Issues
- **[Rule 1 - Bug] Unused type import in use-sse.ts**:
  - `ConnectionState` type was imported but not referenced directly in value space, tripping TypeScript strict check. Removed unused import.

## Verification Results

- `npm run --prefix packages/web build` succeeds: built in 2.79s without errors or warnings.
- `npm run --prefix packages/web test` passes 4/4 tests verifying store hydration, connection state switching, and targeted plan/phase patches.
- Root test suite `npm run test` passes all 21 unit tests across `@gsd-viz/server` and `@gsd-viz/web`.
- Full monorepo build `npm run build` succeeds across `@gsd-viz/shared`, `@gsd-viz/server`, and `@gsd-viz/web`.

## Self-Check: PASSED
- `packages/web/package.json`: FOUND
- `packages/web/vite.config.ts`: FOUND
- `packages/web/src/store/project-store.ts`: FOUND
- `packages/web/src/hooks/use-sse.ts`: FOUND
- `packages/web/src/App.tsx`: FOUND
- `packages/web/src/components/layout/Header.tsx`: FOUND
- `packages/web/src/components/layout/Sidebar.tsx`: FOUND
- `packages/web/src/components/dashboard/PhaseDashboard.tsx`: FOUND
- `packages/web/src/components/dashboard/PlanCard.tsx`: FOUND
- Commits verified: `3d17844`, `96d11c4`, `3111457`.
