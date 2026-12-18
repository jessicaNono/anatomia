# M0.2 — Body-to-organ transition plan

**Status — Preliminary contract.** Interaction design only at this milestone.

## Visual states

| State | Body | Organ | Camera | UI |
| --- | --- | --- | --- | --- |
| `BODY_OVERVIEW` | Opaque or approved layer | In context | Whole body | Systems |
| `SYSTEM_FOCUS` | Dimmed until the user explicitly hides it | System emphasized | Frame the system | Active filter |
| `ORGAN_SELECTED` | Spatial reference retained | Highlight without deformation | Stable | Compact details |
| `ORGAN_DETACHING` | Visible and dimmed | Reversible path from original pose | Interruptible interpolation | Progress |
| `ORGAN_INSPECTION` | Optional translucent body outline | Detailed asset centered | Organ bounds | Authorized tools |
| `ORGAN_RESTORING` | Fades back to saved state | Returns to original pose | Restore snapshot | Actions briefly locked |

Physiology states require prior approval of a separate deformable asset and its educational status.

## Invariants

- Each selected structure has a canonical `structureId` independent of its mesh.
- Save the original pose, camera, layers and selection before detachment.
- Keep the same `structureId` across LOD and asset changes.
- Cancellation restores a deterministic state and releases all resources acquired during the transition.
- Treat the M1 body, M0 heart and future animated heart as having potentially different topologies.
- Vertex-to-vertex interpolation requires an explicit, validated correspondence.

## Mapping across assets

```ts
type AnatomicalBinding = {
  structureId: `anatomy:FMA${number}`;
  role: "body_context" | "organ_inspection" | "physiology";
  sourceAssetId: string;
  sourceConceptId: `FMA${number}`;
  sourceElementIds: string[];
  nodeIds: string[];
  coordinateFrame: string;
  transformToCanonical: number[];
  lod: 0 | 1 | 2;
  reviewStatus: "unreviewed" | "reviewed" | "approved" | "rejected";
};
```

At a minimum, `anatomy:FMA7088` will connect the following heart representations.

- Whole-body subset (`body_context`)
- All 83 meshes of the M0 GLB (`organ_inspection`, pending medical approval)
- A future deformable asset (`physiology`, currently unidentified and blocked)

Acceptance requires an equivalence matrix documenting coordinate frames, units, laterality, orientation, bounds, anatomical center, present and absent structures, and acceptable spatial error. Visual similarity alone is insufficient.

## Scientific dependencies

- An anatomist responsible for the whole body and system and organ groupings
- A cardiac specialist to assess equivalence between the contextual and detailed hearts
- A terminologist for FMA, reference Latin and future French, English and German labels
- A licensing lead for each asset and derivative
- A 3D specialist to document transforms while preserving anatomy
