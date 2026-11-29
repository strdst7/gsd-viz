# Phase 43: Multi-Touch & Mobile Viewport Navigation — Context & Decisions

## Overview
Phase 43 brings first-class touch gesture capabilities to the minimap viewfinder and responsive drawer controls, fulfilling Option 3 of the milestone scope.

## Decisions
1. **Pinch-to-Zoom Gesture Matrix**:
   - Detect dual-touch pointer events on the minimap viewfinder (`touchstart`, `touchmove`, `touchend`).
   - Calculate Euclidean distance between Touch 1 and Touch 2: $d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$.
   - Map ratio $\Delta d$ to proportional zoom level updates through the active `IViewportDriver` (`setZoom()` / `zoomBy()`).
2. **Single-Touch Drag Navigation**:
   - Touch drag on minimap pans the graph camera via `panTo()`.
3. **Responsive Mobile Drawer Behavior**:
   - On viewports $< 640$ px, drawer slides out full-width with a touch swipe/dismiss handle.
