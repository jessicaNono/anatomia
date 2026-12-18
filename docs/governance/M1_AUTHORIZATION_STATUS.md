# M1 authorization status at final review

- **Date** — 2026-11-21
- **Branch reviewed** — `codex/m1-authorization-dossier`
- **Scope** — Documentation and infrastructure preparation only

## Status definitions

- `VERIFIED` — A completed, referenced technical check establishes the fact.
- `APPROVED` — The responsible authority has explicitly accepted the decision.
- `PENDING` — A proposal or prepared check awaits execution or a decision.
- `BLOCKED` — A mandatory condition requires an external person, evidence or resource.

For example, a specification can be `VERIFIED` as present while a separate decision is still required for it to be `APPROVED`.

## Governance record

| Condition | Status | Evidence | Responsible party |
|---|---|---|---|
| BodyParts3D 4.0 as primary source | APPROVED | ADR-0003 and policy decisions | Governance |
| Retain M0 heart and 83 meshes | APPROVED | Manifest, GLB SHA and register | Governance |
| BodyParts3D license and attribution | VERIFIED | Register and CC BY 4.0 notice | Licensing lead |
| Reproducible source archive | VERIFIED | Size, SHA-256 and successful `unzip -t` | Asset build lead |
| Exclude NIH assets with unknown licenses | APPROVED | ADR-0003 and register | Governance |
| Targeted Z-Anatomy imports only | APPROVED | ADR-0003 | Governance and licensing |
| Independent mapping principle | APPROVED | Policy decision | Governance |
| Mapping plan and schema | VERIFIED | `SEMANTIC_MAPPING_PLAN.md` | Technical lead |
| Actual mapping of 83 meshes | PENDING | Outside this assignment, implementation outstanding | Future M1 after GO |
| Viewer contracts clarified | VERIFIED | States, errors, disposal and interfaces documented | Technical lead |
| Viewer contracts accepted | PENDING | Awaiting approval | Architecture |
| Reproducible performance protocol | VERIFIED | LOAD/ORBIT/INTERACT/MEMORY documented | Performance and QA |
| Performance budgets | PENDING | Thresholds proposed, M1 measurements and approval outstanding | Product and technical leads |
| Device inventory | PENDING | Template created, zero `VERIFIED` physical devices | QA and product |
| Selection, navigation, camera, error and visual tests planned | VERIFIED | Matrix and scenarios documented | QA lead |
| Test plan approved | PENDING | Awaiting QA decision | QA lead |
| Node 22 CI configured | VERIFIED | `.github/workflows/ci.yml` inspected locally | DevOps |
| GitHub CI executed | PENDING | No GitHub run observed during this assignment | DevOps |
| Anatomical lead appointed | BLOCKED | Procedure ready, appointment outstanding | Governance sponsor |
| Anatomical checklist approved | BLOCKED | Requires an appointed lead | Anatomical lead |
| Body accepted scientifically | BLOCKED | Signed review outstanding | Anatomical lead |
| Heart accepted for M2 sectioning | BLOCKED | Detailed inspection outstanding | Cardiac specialist |
| M3 deformable model | BLOCKED | External requirements, licensing and validation | Science, licensing and product |

## M0.2 update — whole body

| Condition | Status | Evidence | Responsible party |
|---|---|---|---|
| M0.1 accepted with evidence retained | APPROVED | Decision on 2026-11-21 and validation reports | Governance |
| PART-OF body candidate `FMA20394` identified | VERIFIED | Official tables, 1,258 unique elements | Asset build team |
| BodyParts3D license applies to candidate | VERIFIED | Register and official CC BY 4.0 page | Licensing lead |
| Final whole-body selection | PENDING | Geometric inspection of archive outstanding | Architecture and anatomy |
| Anatomical quality of the body | BLOCKED | Lead appointment and review outstanding | Sponsor and anatomist |
| Body ↔ M0 heart ↔ future animated heart mapping | PENDING | M0.2 contract prepared, equivalence unmeasured | Anatomy and 3D |
| Compliant LOD variants | BLOCKED | Body derivatives and measurements outstanding, budgets awaiting approval | Performance and anatomy |
| Whole-body visual design | PENDING | M0.2 specification only | Product and design |
| Whole-body viewer tests | PENDING | Criteria prepared, execution outstanding | QA |

## Completed checks

- A clean download of the BodyParts3D archive passed `unzip -t` on 2026-11-21.
- Earlier inspection of the M0 GLB found 83 meshes, zero animations and zero bones.
- On 2026-11-21, `npm ci`, type checking, one Vitest test, linting and the build succeeded with Node 22.23.1 and npm 10.9.8.
- Local YAML parsing succeeded and the QA CSV passed structural checks.
- The JSON manifests and `git diff --check` passed during the preceding preparation.

Local inspection confirmed the workflow definition. Remote execution remained `PENDING` until a GitHub run could be observed.

## Closed conditions

- Source selection and licensing rules
- Binary provenance of the M0 heart
- Node 22 runtime and lockfile
- Clarified interfaces, errors, states and GPU ownership
- Proposed measurement method and test coverage
- CI configuration in the repository

## Blocked or pending conditions

- Appointment and mandate of the anatomical lead
- Signed scientific review of the body and inspection of the heart
- Approval of contracts, budgets and test plan
- Physical device inventory
- First successful remote CI run
- Actual measurements, which require approved devices and scenarios

## Decisions requiring human review

1. Will the sponsor appoint the anatomical lead under the proposed procedure?
2. Does the architecture team approve the contracts and state machine?
3. Do product and QA approve the profiles, devices and performance thresholds?
4. Does QA approve the matrix and visual regression criteria?
5. Does DevOps require additional branch protections or mandatory checks?
6. Who can grant a budget exception and for how long?

## Recommendation

**NO-GO for functional M1 development.**

Documentation and CI preparation were ready for review, but several mandatory conditions remained `BLOCKED` or `PENDING`. A GO requires an explicit decision after the anatomical appointment, approval of contracts, budgets and tests, a physical QA inventory and evidence of a successful CI run. These statuses concern project governance and carry no medical validation.

M0.2 retained this verdict. Verification of the PART-OF candidate covered metadata. Body geometry, LODs, cross-asset mapping and scientific review remained open.
