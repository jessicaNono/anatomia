# Anatomical review checklist

**Status — Proposed for review by a qualified anatomist.** Approval is pending.

## Review record

- Asset ID, version, SHA-256 and date
- Source and FMA identifiers
- Reviewer, qualifications and affiliation
- Declared scope — general atlas, heart, sectioning or other
- Software, camera, clipping and settings used
- Verdict — accepted, accepted with reservations or rejected
- Date and signature or approval record

## M1 whole-body consistency

- [ ] Verify anatomical orientation, axes and laterality.
- [ ] Check the relative positions of systems and major organs.
- [ ] Check for swapped or duplicated left and right structures.
- [ ] Document scale, units and proportions.
- [ ] List missing structures and simplifications unambiguously.
- [ ] Compare English names and FMA identifiers against the source.
- [ ] Verify Latin terms against the chosen terminology reference.
- [ ] Identify colors as a teaching convention.
- [ ] Check visible meshes for major artifacts, unexpected holes and intersections that could compromise learning.

## M0 heart inspection required before committing to M2

- [ ] Identify all four chambers and verify their positions.
- [ ] Assess atrial walls, ventricular walls and septa externally and in clipped views.
- [ ] Identify the mitral, tricuspid, aortic and pulmonary valves and inventory leaflets or cusps.
- [ ] Assess papillary muscles and explicitly record the presence or absence of chordae tendineae.
- [ ] Assess the origins and paths of the great vessels.
- [ ] Assess coronary arteries and cardiac veins.
- [ ] Document overlaps between chamber volumes and walls.
- [ ] Test closure, normals, non-manifold surfaces and sectioning behavior for each mesh.
- [ ] Attach a list of missing, incorrect, oversimplified or inadequate elements to the report.
- [ ] Decide separately on suitability for static sectioning and animation.

## Classifying findings

- **Blocker** — Misrepresents anatomy or prevents the main interaction.
- **Major** — An important structure is missing or ambiguous, or a defect is visible in a common scenario.
- **Minor** — A local defect has no impact on the stated learning objective.
- **Informational** — A known limitation requires disclosure, with no immediate correction required.

A single blocker prevents use of the asset in the affected scenario. Each major finding requires an explicit decision to correct, exclude or disclose it before acceptance.
