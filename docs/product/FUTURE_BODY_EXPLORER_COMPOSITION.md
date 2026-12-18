# Proposed layout for the human body explorer

**Status — Product concept only. M1 implementation requires approval.**

## Design principle

The complete human body should dominate the opening screen. The isolated M0 heart serves as a rendering demonstration. The intended landing page starts with the whole body.

```text
┌ Compact header · Brand · Explore · Tour · Quiz · Language · Settings ┐
├ Collapsible navigation ──┬ Main 3D scene ──────────────┬ Inspector ──┤
│ Search                   │ Whole human body            │ Structure   │
│ Systems                  │ Free and contextual camera  │ Translations│
│ Layers                   │ Minimal floating controls   │ Modes       │
│ Filters                  │ Provenance always available │ Sources     │
└──────────────────────────┴─────────────────────────────┴─────────────┘
```

Both panels collapse. On mobile they open as modal drawers, preserving the viewer's initial area. The model stays visible during context transitions so users can follow the spatial relationship between body and organ.

## Reference workflow

1. `BODY_OVERVIEW` — Show the entire body with no selection.
2. `SYSTEM_FOCUS` — Show a system in context within the limits of the anatomical data.
3. `ORGAN_SELECTED` — Highlight a mapped and reviewed structure.
4. `ORGAN_DETACHING` — Show a reversible spatial transition from the organ's original position.
5. `ORGAN_INSPECTION` — Display the detailed inspection asset linked to the same canonical ID.
6. `STRUCTURE_INSPECTION` — Show a validated substructure if an authorized mapping exists.
7. `PHYSIOLOGY_SIMULATION` — Use a separate deformable asset with explicit educational status.
8. `ORGAN_RESTORING` — Return deterministically to the saved body pose and camera.

Steps 3–8 remain subject to the applicable governance gates.

## Visual layout

- Use the available screen for the viewer with compact application controls and overlay panels.
- Put technical information and provenance in a secondary drawer away from the main line of sight.
- Limit permanent controls to rotation, pan, zoom, recentering and immersive mode.
- Disable unavailable features and label them “Coming soon.”
- Allow users to interrupt transitions lasting 250–600 ms. Apply changes instantly with `prefers-reduced-motion`.
- Assign system or structure colors only after documenting and reviewing the palette.

## Future visual acceptance criteria

- The entire body is visible in the first READY frame on the selected QA profiles.
- With panels collapsed, the viewer covers at least 80% of usable desktop space.
- Panels leave the selected structure visible after camera transitions.
- The organ's original location remains clear during detachment.
- Returning to the body preserves pose, layer and selection continuity.
