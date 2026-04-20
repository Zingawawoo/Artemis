# Phaser Dev Improvement Tracker
Date: 2026-02-20
Batch: `cockpit-polish-ship2-v1`

Use the IDs below when asking for rollbacks (example: `revert IMP-02 and IMP-04`).

## Implemented Improvements

### IMP-01: Cockpit Fit Controls
- Goal: Keep `ship2.png` framed better across desktop/mobile without manual recropping.
- Files:
  - `phaser-dev/css/hud-overlay.css`
  - `phaser-dev/css/responsive.css`
- Change:
  - Added cockpit fit CSS variables on `.windshield-layer`:
    - `--cockpit-scale`
    - `--cockpit-y-offset`
    - `--cockpit-vignette`
  - Added responsive overrides for `max-width: 1200px` and `max-width: 900px`.

### IMP-02: Cockpit Depth Layers
- Goal: Add depth and blend the cockpit image with space using non-intrusive overlays.
- File:
  - `phaser-dev/css/hud-overlay.css`
- Change:
  - Added `.windshield-layer::before` (reflection/light pass).
  - Added `.windshield-layer::after` (edge vignette pass).

### IMP-03: Cockpit Settle-In Animation
- Goal: Avoid abrupt static cockpit appearance when the scene loads.
- File:
  - `phaser-dev/css/hud-overlay.css`
- Change:
  - Added `@keyframes cockpit-settle`.
  - Applied animation to `.cockpit-window-image`.
  - Added `prefers-reduced-motion` fallback in `responsive.css`.

### IMP-04: Thrust-Reactive Cockpit Motion/Grading
- Goal: Make cockpit response feel tied to movement speed.
- File:
  - `phaser-dev/js/scenes/space-scene.js`
- Change:
  - Added thrust-driven rumble (`rumbleX`, `rumbleY`) in `updateShipCockpitParallax`.
  - Exposed `--ship-thrust` CSS variable per frame to drive cockpit intensity.
  - Updated cockpit image filter/scale in CSS to react to `--ship-thrust`.

## Fast Revert Guide
- Revert specific IDs only:
  - `IMP-01`: remove cockpit fit variables + responsive overrides.
  - `IMP-02`: remove `windshield-layer` pseudo-element overlay blocks.
  - `IMP-03`: remove `cockpit-settle` keyframes + animation assignment.
  - `IMP-04`: remove thrust rumble and `--ship-thrust` style property updates.

