# Anatomical assets

`bodyparts3d-heart.glb` is a technical derivative of BodyParts3D release 4.0.

`bodyparts3d-mvp.glb` is the reproducible MVP context derivative: the full skin envelope plus the
BodyParts3D compound elements for heart, stomach, both kidneys and urinary bladder. Its scope is
intentionally limited and is declared in `bodyparts3d-mvp.manifest.json`; absent organs are not implied.
The body viewer also loads `bodyparts3d-brain.glb` in the same source coordinate system.
Its 59 elements appear as the selectable `FMA50801` compound in context and can be inspected
individually in the brain laboratory. See `bodyparts3d-brain.manifest.json` for their provenance.

The **Systems** view loads the skin envelope and one anatomical layer from `systems/` on demand.
The circulation layer uses an experimental discocyte surface as an enlarged marker. The [systems
manifest](systems/manifest.json) records the source release, coverage, geometry and licenses.

The **3D atlas** view uses the HRA United v1.10 [female](visible-human/female-v1.10.json) and [male](visible-human/male-v1.10.json) catalogues for the assembled reference bodies. BodyParts3D remains accessible through the reference selector and the [exploration catalogue](exploration/catalog-v1.json). Source-specific credits accompany the scene.

See `LICENSE.md`, `manifest.json`, and `docs/licenses/ASSET_REGISTER.md` before reuse.
