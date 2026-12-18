# M0.2 — Whole-body explorer layout

**Status — Visual specification only.** This is a design proposal for a future implementation.

## Intent

The whole body provides a permanent spatial reference at the center of the screen. The interface should feel like a brightly lit anatomy worktable. Panels recede to keep the model visible. Clearly mark unverified data and its limitations.

```text
┌ Brand · Explore · Learn                                  EN · Help · Settings ┐
│                                                                               │
│  Systems / search       WHOLE-BODY VIEW                   Context             │
│  ┌───────────────┐      ┌──────────────────────┐         ┌───────────────┐    │
│  │ Overview      │      │                      │         │ Name / Latin  │    │
│  │ Systems       │      │ Head-to-toe view     │         │ Review status │    │
│  │ Layers        │      │ Landmark and shadow  │         │ Provenance    │    │
│  │ Favorites     │      │                      │         │ Actions       │    │
│  └───────────────┘      └──────────────────────┘         └───────────────┘    │
│                         Orbit · Zoom · Recenter                               │
└───────────────────────────────────────────────────────────────────────────────┘
```

## Hierarchy and intended behavior

- In READY, frame the body from head to toe in a documented anatomical orientation. Keep it still until an animated asset receives approval.
- On desktop, give the viewer at least 80% of usable space when panels collapse.
- On mobile, prioritize the viewer. Use drawers for search and inspection, touch targets of at least 44 px and temporary overlays that keep the body accessible.
- Limit permanent controls to orbit, zoom, pan, recenter and fullscreen.
- Show planned systems in navigation as disabled “Coming soon” entries until M1 opens.
- Keep provenance and review status accessible outside the main line of sight.

## Proposed visual language

- Use an off-white to pale blue background, soft directional lighting and a subtle contact shadow.
- Use blue for navigation and reserve turquoise for approved focus states.
- Document and review the palette before using anatomical color coding.
- Use a restrained sans serif typeface. Reserve tabular numbers and measurements for secondary panels.
- Allow 180–320 ms for interface transitions and 350–600 ms for spatial transitions. Support interruption and instant transitions with `prefers-reduced-motion`.

## Reference frames to produce after authorization

Visual baselines should cover wide desktop, short desktop, portrait tablet and mobile layouts. Record the commit, asset SHA, camera, viewport, DPR, browser and “concept” or “implementation” status for each image. M0.2 provides a layout specification only.
