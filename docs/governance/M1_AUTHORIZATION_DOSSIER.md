# M1 authorization dossier

**Date** — 2026-11-21

## Authorized scope before M1

This dossier covers provenance, anatomical review, semantic mapping, viewer contracts, performance budgets and test planning. M1 functionality requires separate authorization.

## Decisions already made

- BodyParts3D 4.0 is the primary M1 source (`ADR-0003`).
- Z-Anatomy imports must be targeted and audited.
- NIH 3D assets require a confirmed license.
- Retain the M0 heart and its 83 meshes without claiming medical approval.
- The M3 deformable heart will be a separate asset.
- Node 22 LTS is the reference runtime. The `package-lock.json` file is mandatory.

## Prerequisites for opening M1

`M1_AUTHORIZATION_STATUS.md` contains the authoritative status record. Technical verification (`VERIFIED`) and responsible approval (`APPROVED`) are separate decisions.

| Condition | Expected evidence | Status |
|---|---|---|
| M1 source selected | ADR-0003 accepted | Verified |
| BodyParts3D license and attribution recorded | Register and adjacent notice | Verified |
| Official archive reproducible | Clean download SHA-256 and ZIP test | Verified |
| Anatomical review lead appointed | Name, role, scope and signature procedure | Blocked — external expertise |
| Anatomical checklist approved | Version signed by the lead | Blocked — external expertise |
| Minimum mapping defined | Schema, identifier rules, statuses and tests | Verified at specification level |
| Viewer contract approved | Interfaces and errors documented | Awaiting approval |
| Reference devices available | Actual hardware and browser inventory | Blocked — product and QA decision |
| Performance budgets approved | M1 thresholds and measurement method | Awaiting approval |
| M1 test plan approved | Automation matrix and failure criteria | Awaiting approval |
| CI runtime | Node 22 LTS and `npm ci` | Workflow added, remote run unverified at this milestone |

## Decision at the time of review

**M1 authorization remained pending.** Binary provenance was verified and the technical documents were ready for approval. The review lead, reference devices and approval of contracts, budgets and tests were still outstanding. Functional M1 development requires an explicit update to this table and a governance decision.

## Dossier verification

Checks ran on 2026-11-21 with Node 22.23.1.

| Check | Result |
|---|---|
| Manifest and `package.json` parsing | Passed |
| `git diff --check` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | Passed — 1 of 1 test |
| `npm run lint` | Passed |
| `npm run build` | Passed |
| BodyParts3D archive integrity (`unzip -t`) | Passed |

These checks established the technical integrity of the dossier and detected no regressions. Anatomical validation and approval of the proposed performance budgets remained separate tasks.

## Supporting documents

- `docs/architecture/ADR-0003-BODYPARTS3D-M1-PRIMARY-SOURCE.md`
- `docs/licenses/ASSET_REGISTER.md`
- `docs/validation/ANATOMICAL_REVIEW_CHECKLIST.md`
- `docs/anatomy/SEMANTIC_MAPPING_PLAN.md`
- `docs/architecture/VIEWER_CONTRACTS.md`
- `docs/performance/M1_BUDGETS.md`
- `docs/testing/M1_AUTOMATED_TEST_PLAN.md`
- `docs/governance/EXTERNAL_EXPERTISE_DECISIONS.md`
- `docs/governance/M1_AUTHORIZATION_STATUS.md`
- `docs/qa/DEVICE_INVENTORY.csv`
- `docs/validation/ANATOMICAL_REVIEWER_APPOINTMENT.md`
