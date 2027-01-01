# Mapping evidence

Run `node scripts/build-visible-human-context.mjs --check --evidence` with the [cached inputs](../assets/PIPELINE.md). The optional sidecars in `results/crosswalk` retain the source rows, conflicts, exclusions and the historic first-labelled decision. The first row is a display choice, never expert approval. HRA United v1.10 attribution and CC BY terms are in the [register](../../public/assets/anatomy/LICENSE.md).

`conceptTsv` projects explicitly curated FMA/UBERON concept pairs onto a subset of [SSSOM](https://doi.org/10.1093/database/baac035) columns. Keep the JSON for row history, candidate membership and exclusions. Comments can express uncertainty. No mapping set metadata, confidence model or interoperability certification is supplied by the TSV alone.
