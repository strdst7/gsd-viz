---
task_id: 20261111-theme-audit-and-guidelines
title: Comprehensive Theme Audit, Contrast Remediation and Theme Guideline
date: 2026-11-11
status: complete
---

# Summary: Theme Audit, Contrast Remediation and Guidelines

## Completed Work
1. Audited and fixed contrast and theme consistency across:
   - `ProjectTreeView.tsx` (Phases, Milestones, Plans, Tasks)
   - `WorkloadMatrix.tsx` (Heatmap cells, Agent role column, Selected breakdown panel)
   - `MacroToolbar.tsx` (Layout toggles, zoom controls, minimap button)
   - `PlanCardNode.tsx` & `FleetOverview.tsx` (High contrast text tokens)
   - `MarkdownDrawer.tsx` & `MarkdownRenderer.tsx` (Wipeout high-contrast prose styles)
2. Created `THEME_GUIDELINE.md` at root of `gsd-viz` documenting:
   - The dual-layer CSS variable and geometric token model
   - Strict prohibitions against hardcoding dark slate utilities (`text-slate-400`, `bg-slate-900`)
   - Mandatory component checklist for top bars, trees, matrix tables, and drawers
   - Step-by-step process for introducing new themes without regressions
3. Verified clean production build (`tsc -b && vite build`) and full test suite passing (120/120 tests).
