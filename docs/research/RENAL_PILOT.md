# Kidney pilot v1 · proposal for review

Run `node scripts/research/renal.mjs > pilot.json` outside public assets. Keep the exact file and SHA-256 with the study record. [United v1.10 credits](../../public/assets/anatomy/LICENSE.md). The panel fixes two directions, two sides for papillae, pyramids and both calyx types, two ureter controls per direction and four papilla queries with the compatible side withheld. Side comes only from a single documented kidney or pelvis/ureter group. A missing or conflicting source group stops preparation.

**Task.** For the source set, identify all acceptable meshes on the target side among the available candidates. Two independent readers receive randomized candidate orders without predictions. Blank form per query

| Panel digest | Scene digest | Query | Reader code | Decision | Target keys | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

Allow a set, absence in this pool, unresolved or out of scope. A third reviewer adjudicates disagreement without overwriting original decisions. Require an appointed anatomy lead before issuing any reference labels. No patient information.

**Scoring.** Compare all direct ID matches with matches restricted by documented parent region and side. Primary endpoint is exact set agreement among adjudicated resolvable queries, with abstentions counted as failures. Separately report unresolved and excluded cases, opposite-side errors, coverage and false matches on negative controls. Report disagreement before adjudication.

**Holdout.** All six pilot terms are development only. Keep both directions, controls and instances of one concept together. Call `assertDisjoint` before evaluation. Estimate paired discordance at the concept level in the pilot. With a statistician, simulate clustered paired outcomes across plausible discordance rates to select the number of independent concepts for a prespecified effect and power. Freeze the sample size, split, code and interpretation before opening held-out labels. Two catalogues cannot support population inference.
