# Phase 48 Context: Standalone Interactive Single-File Report Exporter

## Phase Overview
- **Phase Number:** 48
- **Phase Name:** Standalone Interactive Single-File Report Exporter
- **Milestone:** v2.1 Timeline Scrubber, Agent Token Telemetry & Interactive Report Exporter
- **Goal:** Package active project milestone dashboards into offline, zero-dependency, self-contained single-file HTML reports preserving interactive topology and theme styling.
- **Requirements Covered:** EXPO-01, EXPO-02, EXPO-03, EXPO-04, EXPO-05

---

## Decisions Locked

### 1. Packaging & Bundling Architecture
- **Engine Choice:** Single-file distribution bundling the application runtime and active project snapshot using inlined assets (`vite-plugin-singlefile` or dedicated offline report compiler).
- **Zero-Network Invariant:** 100% self-contained `.html` artifact:
  - All CSS themes, fonts, SVG icons, and geometry profiles inlined.
  - Zero external CDN links or network requests (`file:///` protocol ready).
- **Sanitization & Security:** Inlined JSON snapshot escaped using Unicode entities (`\u003c/script\u003e`, `\u0026`) to eliminate script injection vectors and XSS risks from planning markdown.

### 2. UI Triggers & Export Actions
- **Header Button:** Export icon button located in `Header.tsx` action cluster.
- **Command Palette:** Registered command `Export Standalone HTML Report` in `SearchModal.tsx`.
- **Feedback:** Progress toast during compilation and direct browser file download trigger (`gsd-viz-report-[milestone]-[date].html`).

### 3. Interactive Topology & Executive Print Layout
- **Interactive Offline Capabilities:**
  - Interactive pan/zoom DAG viewer with phase detail drawer operable without a backend server.
  - Active theme morphology preservation (retains user's selected theme at export time).
- **Executive Summary Print Mode:**
  - Dedicated `@media print` CSS stylesheet formatting key milestone KPIs, phase deliverables, requirement traceability, and release notes for direct paper printing or PDF generation.
