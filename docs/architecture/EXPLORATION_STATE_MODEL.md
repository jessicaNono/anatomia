# Proposed exploration state model

**Status — Preliminary contract, PENDING APPROVAL.** This document specifies proposed M1, M2 and M3 states.

## Product state machine

```mermaid
stateDiagram-v2
  [*] --> BODY_OVERVIEW
  BODY_OVERVIEW --> SYSTEM_FOCUS
  SYSTEM_FOCUS --> BODY_OVERVIEW
  BODY_OVERVIEW --> ORGAN_SELECTED
  SYSTEM_FOCUS --> ORGAN_SELECTED
  ORGAN_SELECTED --> ORGAN_DETACHING
  ORGAN_SELECTED --> BODY_OVERVIEW
  ORGAN_DETACHING --> ORGAN_INSPECTION
  ORGAN_DETACHING --> ORGAN_RESTORING: annulation
  ORGAN_INSPECTION --> STRUCTURE_INSPECTION
  STRUCTURE_INSPECTION --> ORGAN_INSPECTION
  ORGAN_INSPECTION --> PHYSIOLOGY_SIMULATION
  PHYSIOLOGY_SIMULATION --> ORGAN_INSPECTION
  ORGAN_INSPECTION --> ORGAN_RESTORING
  ORGAN_RESTORING --> BODY_OVERVIEW
```

## Responsibilities

| Module | Responsibility | Outside its scope |
| --- | --- | --- |
| `asset-runtime` | Resolve, verify, load and release assets and LODs | Deciding anatomical accuracy |
| `anatomy-catalog` | Stable identifiers, relations and review status | Direct references to Three.js objects |
| `layer-controller` | Visibility and opacity of mapped groups | Inferring layers from mesh names |
| `camera-controller` | Framing, snapshots and interruptible transitions | Owning selection |
| `selection-controller` | Map picking results to a validated `StructureId` | Exposing technical node names to the UI |
| `extraction-controller` | Transition between body and inspection, then restore | Modifying source geometry |
| `annotation-runtime` | 3D anchors and screen placement | Storing scientific translations |
| `physiology-runtime` | Play a declared animation and expose its status | Generating a simulation from a static OBJ |
| `i18n` | French, English and German interface and preferences | Defining canonical terminology |
| `learning` | Guided paths, steps and quizzes | Approving scientific content |

## Identity across representations

```ts
type AssetRole = "body_context" | "organ_inspection" | "physiology";

type AnatomicalRepresentation = {
  structureId: `anatomy:FMA${number}`;
  assetId: string;
  role: AssetRole;
  lods: readonly string[];
  mappingVersion: string;
  reviewStatus: "unreviewed" | "in_review" | "accepted" | "rejected";
};
```

One `StructureId` can have three representations. Switching requires explicit checks of identity, axes, units, anchor pose, license, mapping and review status before activation. Never silently substitute one representation for another.

## Transition invariants

- Each transition has a `transitionId`, an `AbortSignal` and a safe return state.
- `ORGAN_DETACHING` saves a snapshot of the camera, layers, selection and original transform.
- If the detailed asset fails to load, restore the body context. Never present a geometric proxy as the final result.
- `PHYSIOLOGY_SIMULATION` requires an asset declared deformable and a notice distinguishing an illustration, an educational model and a quantitative simulation.
- Release GPU resources from the previous representation only after the next representation renders a successful frame or the original state is restored.
