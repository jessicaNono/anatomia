# M0.2 report — preparing the whole body

- **Date** — 2026-11-21
- **Scope** — Research, product architecture and acceptance criteria only

## Outcome

M0.2 identified the BodyParts3D 4.0 PART-OF compound `FMA20394` as the **preferred candidate** for whole-body context. The official tables list 1,258 unique elements, consistent with the 1,258 published OBJ files. The work covered documentation only. It introduced no whole-body asset, M1 interaction or change to the M0 heart.

## Deliverables

- `docs/research/M0_2_WHOLE_BODY_ASSET_SELECTION.md` — PART-OF and IS-A comparison, evidence, limitations and conversion requirements
- `docs/product/M0_2_WHOLE_BODY_COMPOSITION.md` — Body-centered layout
- `docs/architecture/M0_2_BODY_TO_ORGAN_TRANSITION_PLAN.md` — States and cross-asset mapping
- `docs/performance/M0_2_WHOLE_BODY_LOD_STRATEGY.md` — Progressive LOD strategy and safeguards
- `docs/testing/M0_2_WHOLE_BODY_ACCEPTANCE.md` — Future viewer tests and acceptance criteria
- Updated asset register, roadmap and M1 authorization status

## Completed checks

- Downloaded the four official BodyParts3D `LATEST` tables.
- Counted concepts, relations and unique elements.
- Computed SHA-256 checksums for the tables.
- Confirmed `FMA20394` / `BP9297` and its 1,258 unique `FJ…` identifiers.
- Compared counts against the provider's published figures.
- Ran `git diff --check` on the documentation changes.
- Passed type checking, 4 Vitest tests, linting and the build under Node 22.23.1 and npm 10.9.8.

The first attempt exposed an incompatibility between the shell's Node 14.21.3 and npm 10.9.8. No check from that attempt was recorded as passing. The full suite then ran explicitly under Node 22 LTS and exited with code zero.

This assignment excluded downloading or converting the complete geometry archives. Triangle counts, normals, FPS, memory and anatomical quality therefore had no new results.

## Dependencies and blockers

1. Appoint the anatomical lead and sign the review protocol.
2. Perform a reproducible geometric inspection of the candidate's 1,258 OBJ files.
3. Approve QA profiles and budgets, then generate and measure LOD variants.
4. Validate coordinate frames and `FMA7088` equivalence across the body, M0 heart and future animated heart.
5. Obtain product and design approval for the layout and visual states.
6. Obtain architecture and QA approval for contracts and tests.

## Recommendation

**M1 NO-GO.** Subject to governance approval, the next M0.2 technical task should cover only offline inspection of the PART-OF archive and production of metrics. Whole-body integration into the viewer must wait until all M1 entry conditions are met.
