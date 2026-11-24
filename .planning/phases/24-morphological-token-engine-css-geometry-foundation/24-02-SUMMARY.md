# Plan 24-02 Summary: Spatial Layout Invariance & Zero CLS

## What Was Done
1. **Spatial Bounding Envelopes Locked**:
   - `Header.tsx`: Locked top bar with `h-14 min-h-[3.5rem] max-h-14 overflow-hidden` to avoid child font-metric bleed.
   - `MasterLayout.tsx`: Locked view mode tabbar sub-bar container to `h-10 min-h-[40px] max-h-10 px-2 sm:px-4 select-none`.
   - `ViewModeTabs.tsx`: Standardized both geometric (`isGeometric`) and standard tablists to invariant `h-8` outer containers with `h-7` button contents and aligned paddings.
   - `BottomTelemetryBar.tsx`: Locked footer strip to `h-10 min-h-[40px] max-h-10 px-4 flex items-center`.
2. **Automated Layout Invariance Test Suite**:
   - Created `packages/web/test/geometry-cls-stability.test.ts` (5 tests passing).
   - Validated that `Header`, `MasterLayout`, `ViewModeTabs`, and `BottomTelemetryBar` maintain their exact spatial bounding envelopes.
   - Verified that `index.css` sets `scrollbar-gutter: stable both-edges` on `html`.
3. **Verification**:
   - All 145 web unit tests across 41 suites pass with 0 failures.
