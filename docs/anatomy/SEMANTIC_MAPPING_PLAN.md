# Semantic mesh mapping plan

## Objective

Separate technical identifiers (`FJ2417` and GLB node names) from the stable anatomical concepts used by the viewer, content and translations.

## Canonical identity

Where an FMA identifier exists, assign each concept an immutable internal ID of the form `anatomy:<fma-id>`. Use BodyParts3D IDs and GLB nodes only as source references. Public interfaces use the canonical ID.

```ts
type ReviewStatus = "unreviewed" | "in_review" | "accepted" | "accepted_with_reservations" | "rejected";

type AnatomicalStructure = {
  id: `anatomy:FMA${number}`;
  source: { dataset: "BodyParts3D"; release: "4.0"; conceptId: `FMA${number}` };
  labels: { latin: string | null; en: string; fr: string | null; de: string | null };
  meshBindings: Array<{ assetId: string; nodeName: string; elementId: `FJ${number}` }>;
  relations: Array<{ kind: "part_of" | "is_a"; targetId: `anatomy:FMA${number}` }>;
  review: { status: ReviewStatus; recordId: string | null };
};
```

A `null` translation means the label is unavailable or unverified. Never invent a translation. Latin provides reference terminology. Use stable IDs as interface keys.

## Procedure

1. Import the official `partof_parts_list_e.txt` and `partof_element_parts.txt` tables into a versioned generated artifact with input checksums.
2. Build the mapping from FMA concepts to FJ elements to GLB nodes.
3. Detect orphan nodes, duplicates and missing referenced elements.
4. Import PART-OF and IS-A relations from the source tables. Geometry alone cannot establish these relations.
5. Add Latin, French and German labels only from documented terminology sources.
6. Assign each structure its own review status.
7. Generate a coverage report and fail the build if an accepted mapping becomes inconsistent.

## Stability rules

- The internal ID survives optimization and changes in level of detail (LOD).
- Multiple nodes or LODs can represent the same concept.
- Mapping a node to multiple concepts requires explicit justification in the review record.
- Composite groups such as the heart (`FMA7088`) reference their elements and preserve access to selectable substructures.
- Each anatomical correction creates a new asset version and retains the previous audit trail.

## M1 mapping acceptance criteria

- Every distributed node has a source element or a documented exception.
- Every clickable concept has an internal ID, FMA ID, English label and review status.
- All internal IDs are unique and all referenced nodes exist.
- A serialization test checks ID stability across builds.
- The report distinguishes technical coverage from anatomical validation.
