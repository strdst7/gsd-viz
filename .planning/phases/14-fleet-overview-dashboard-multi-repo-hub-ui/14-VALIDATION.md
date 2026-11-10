# Phase 14 — Validation Strategy: Fleet Overview Dashboard & Multi-Repo Hub UI

## Overview
Phase 14 delivers the user-facing Multi-Project Fleet Overview dashboard (`HUB-04`) and workspace root scanner modal (`HUB-05`). This document maps all requirements to automated verification tests.

---

## Requirements to Verification Matrix

| Requirement | Description | Test Type | Automated Verification Command |
|---|---|---|---|
| **HUB-04** | Fleet Overview dashboard displaying discovered projects as high-density status cards with progress bars and active switcher | Component / State | `node --import tsx --test packages/web/test/fleet-overview.test.ts` |
| **HUB-05** | Workspace directory selector and scanner modal with depth controls, discovery list, and localStorage persistence | Component / Unit | `node --import tsx --test packages/web/test/fleet-overview.test.ts` |

---

## Validation Architecture
- Test file: `packages/web/test/fleet-overview.test.ts`
- Automated pass across workspace: `npm --prefix packages/web test`
- Workspace build: `npm --prefix packages/web run build`
