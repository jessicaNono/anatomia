# M0.2 — Whole-body viewer tests and acceptance criteria

**Status — Unexecuted test plan. Required for M1 entry.**

## Assets and mapping

- Account for the 1,258 expected PART-OF elements exactly once each or justify exceptions explicitly.
- Resolve `FMA20394` to the pinned source list and detect any lost entries.
- Record the asset, release, `FJ…`, `FMA…` concepts, role, LOD and review status for each distributed node.
- Preserve the 83 M0 heart meshes and their IDs. Explicitly test equivalence with the heart in the whole body.
- Reproduce bounds, units, axes, laterality and transforms across builds.

## Geometry and rendering

- Automatically report empty OBJs, NaN/Inf values, degenerate triangles, missing or inverted normals, components and open surfaces.
- Frame the entire body at the first READY state on each approved viewport.
- Keep all structures within the frustum on recentering. Preserve the intended state on resize, rotation and zoom.
- Visual review must find zero critical cases of z-fighting, clipping or incorrect transparency.
- Compare outlines before and after LOD changes from anterior, posterior, lateral and oblique views.

## Loading, errors and resources

- Test cold cache, resumption, 404, timeout, invalid GLB, checksum mismatch, cancellation and retry.
- Bound loading time, show accessible errors and recover with a single scene.
- Repeatedly load and unload bundles and check for monotonic growth in geometry and texture counts.
- Handle WebGL loss and restoration according to the viewer contract.

## Navigation, responsive behavior and accessibility

- Test orbit, zoom, pan and recentering on Chromium, Firefox, WebKit and mobile and tablet viewports.
- Verify keyboard and touch controls, visible focus, accessible labels and `prefers-reduced-motion`.
- Target 80% of usable desktop space for the viewer with panels collapsed.
- Ensure mobile drawers leave controls accessible and avoid prolonged obstruction of the body.

## Performance

- Run LOAD-01 and ORBIT-01 five times after warm-up on approved physical devices.
- Report raw and aggregate values. Await budget approval before declaring compliance.
- Test each LOD and bundle strategy, including swaps during camera motion.

## Human review

- **Anatomist** — Overall consistency, laterality, spatial relationships and missing or insufficient structures.
- **Visual QA** — Hierarchy, readability, responsive behavior and baseline comparison.
- **Licensing** — Manifest, attribution, modifications and exact redistributed files.
- **Product and architecture** — Body-to-organ contracts and state behavior.

Viewer acceptance requires every blocking check to run against the same commit and asset SHA. A screenshot or a successful build alone is insufficient.
