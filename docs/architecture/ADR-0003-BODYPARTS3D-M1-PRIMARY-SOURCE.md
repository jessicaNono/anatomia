# ADR-0003 — BodyParts3D as the primary source for M1

- **Status** — Governance accepted the decision. Technical authorization for M1 remains conditional.
- **Date** — 2026-11-21
- **Supersedes for M1** — ADR-0001

## Context

M0 confirmed that BodyParts3D 4.0 provides an adult male model, individual OBJ meshes, FMA identifiers and IS-A/PART-OF relations. The official license at the time of review was CC BY 4.0. Z-Anatomy offers broader coverage but combines contributions with differing obligations. NIH 3D licenses vary by entry.

## Decision

BodyParts3D 4.0 is the primary anatomical source for M1. Trace each integrated asset to release 4.0, its source archive and checksum, the FMA and BodyParts3D identifiers, and the official attribution notice.

Use Z-Anatomy only for targeted, secondary imports. Each asset requires a record confirming the author, exact object, license, ShareAlike obligations, modifications and compatibility with the intended distribution.

Exclude NIH 3D until the license for the specific entry and file has been confirmed.

## Consequences

- The application can use its own license. Keep data notices alongside the assets and in the register.
- Retain the M0 heart as a technical derivative without medical approval.
- Start M1 only after meeting the criteria in the authorization dossier.
- M2 requires an anatomical inspection of the heart. M3 requires a separate deformable model.

## When to revisit the decision

Reassess if the official license changes, the archive cannot be reproduced, an anatomical review finds defects incompatible with the MVP, or a reasonable LOD strategy cannot meet the performance budgets.
