# Catalogue audit

Run `node scripts/research/coverage.mjs` from the repository root. Keep a copy of the JSON and pass its path as the first argument on the next run to see changed, added and removed assignments. Results under `results/coverage` include input hashes and a CSV row per mesh. Empty counts mean no direct ID.

On the 95958e2 catalogues, 507 IDs occur in both United references. 417 appear once per reference, 78 have the same repeated count and 12 differ. Of the 69 also present in BodyParts3D, 55 occur once in each. Only FMA punctuation is normalized. A missing key says nothing about anatomical absence. Neither equality nor differences in technical counts establish anatomical equivalence or population differences.

[Credits and reuse terms](../../public/assets/anatomy/LICENSE.md) for HRA United v1.10 and BodyParts3D 4.0.
