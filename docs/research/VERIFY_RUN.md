# Offline replay

Use Node from `.nvmrc`. Run `npm run research -- --preset train`, then `npm run research -- --verify PATH_TO_RUN`. Repeat for pulse and balanced. The existing v1 JSON protocol stays importable. Older runs without a summary digest must be regenerated from their protocol for verification.

Exact replay compares the serialized protocol and CSV on a fixed environment. Add `--numeric` for another JS runtime with identical solver and dependency lock. Absolute tolerance is 1e-10 per value for the example presets, with identical sample count and peak grid time. Hash checks always precede replay. The recorded command is descriptive, never executed. Revision, tree and dirty state may be null in archives. Copy only the four run files. Compare the summary hash against an independently held copy for authenticity. Internal digests alone detect accidental changes.

A future [Provenance Run Crate](https://www.researchobject.org/workflow-run-crate/profiles/provenance_run_crate/) adapter can map the CLI to a software application, a run to CreateAction and its protocol and exports to input and result files. Stable identifiers, explicit licensing, execution times and profile validation remain necessary before claiming conformance.
