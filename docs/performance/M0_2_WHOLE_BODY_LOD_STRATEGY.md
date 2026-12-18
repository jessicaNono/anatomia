# M0.2 — Whole-body LOD and performance strategy

**Status — Proposed for measurement. Budget approval pending.**

## Principle

The available BodyParts3D source already has a reported 99% reduction. Use it as the reference source level. Derive additional levels per element or coherent group and check outlines, anatomical boundaries and mapping stability.

| Level | Intended use | Content | Loading |
| --- | --- | --- | --- |
| LOD2 context | Initial mobile view or distant body | Outline and validated major systems | Priority |
| LOD1 navigation | Standard whole-body view | Authorized selectable structures | Progressive |
| LOD0 source | QA inspection and suitable close-ups | Provider's 99% geometry as supplied | On demand |
| Organ asset | Dedicated inspection | M0 heart or another versioned derivative | Separate, on demand |

The numbers describe viewing distance and use. Absolute detail depends on the source.

## Proposed pipeline

1. Inventory source geometry by `FJ…`.
2. Group downloads by system and visual priority while preserving individual identities.
3. Generate derivatives deterministically, preserving boundaries and critical fine structures.
4. Evaluate glTF compression separately. Choose meshopt or Draco based on measured decoding cost. Use textures only from authorized sources or explicitly declare illustrative materials.
5. Record a manifest for each bundle with SHA, concepts, nodes, triangles, bytes, bounds, tool, version and parameters.
6. Load progressively using atomic swaps, hysteresis and reference-counted GPU cleanup.

## Safeguards

- Review valves, fine vessels, nerves and contact surfaces before any uniform decimation.
- Preserve laterality and distinct exposed concepts. Avoid introducing false detail at any LOD.
- Resolve picks through canonical mappings. Triangle indices may change.
- Keep selected organs visible and their poses stable during swaps.
- Set geometric deviation tolerances per category after inspection.

## Measurements required for selection

For every approved QA profile and LOD, measure transferred and decoded bytes, fetch, parse and upload times, first useful frame, triangles, draw calls, p5 and median FPS, p95 frame time, orbit and zoom latency, GPU counters and stability over load/dispose cycles. Follow `M1_BUDGETS.md`.

The proposed thresholds for the initial asset (10–12 MB, 500–750k triangles, 150–250 draw calls) remain **PENDING**. Use them to design test variants. Compliance requires approval.

## Selection criterion

Choose the smallest set meeting both signed anatomical readability criteria and approved budgets. If every derivative falls short on either condition, keep the decision blocked to preserve anatomical accuracy and viewer stability.
