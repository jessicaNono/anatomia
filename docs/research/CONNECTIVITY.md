# Connectivity compatibility gate

Run `node scripts/research/network.mjs FILE.json` with the shape in [the two-node unit fixture](../../scripts/research/network.test.mjs). No real connectivity data ship here. The contract is deliberately narrow. Each row is a source and each column a target. Both matrix axes must repeat the ordered IDs. Each node needs one unique parcel in the referenced version. Supply dimensionless weights, nonnegative delays in ms, provenance and an independently checked SHA-256 for the source.

[The Virtual Brain](https://docs.thevirtualbrain.org/manuals/UserGuide/UserGuide-Overview.html) uses connectivity with neural mass models, including connection strengths and delays. This gate has no simulator, geometry projection or TVB file reader. Verify conventions before any future conversion. The 59 displayed meshes do not define functional parcels. Never infer connectivity from surface proximity.

This gate cannot detect values silently permuted under unchanged labels, verify an external source digest, or adjudicate licenses. The two accepted license strings are a pilot filter. Review source, parcel crosswalk and permissions before any integration.
