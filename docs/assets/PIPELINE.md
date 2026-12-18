# Reproducible BodyParts3D heart pipeline

This M0 pipeline is intentionally separate from application code. Source archives stay out of Git.

1. Read the current provider licence before every refresh.
2. Download `partof_BP3D_4.0_obj_99.zip` and `partof_element_parts.txt` from the official release page.
3. Record retrieval date and SHA-256 in `public/assets/anatomy/manifest.json`.
4. Run `scripts/build-bodyparts3d-heart.sh` with the archive, output and index paths.
5. Inspect the GLB visually and with `assimp info`; do not infer anatomical correctness from a successful conversion.

Verified M0/M1-gate inputs retrieved 2026-11-21:

- `partof_BP3D_4.0_obj_99.zip`: 64,888,505 bytes; SHA-256
  `9fbc713fffeee924a5a657d9813d84d7eb957bded63adb854931dd5e3eb61c97`; `unzip -t` passed.
- `partof_element_parts.txt`: SHA-256
  `3f5f6df1028eb122b30de77c711597b6bb8e5541658e5985859fd228adbf88ea`.

The converter preserves one named scene node per BodyParts3D element so later selection experiments
can address structures independently. It does not create a rig, morph target, or medically validated
material. Those absences are deliberate M0 limits.

The heart inspector uses a mapping of 83 individual FJ meshes and 17 FMA groups from the
verified PART-OF element table. Some groups share meshes. FJ identifiers denote source geometry
and are available individually without assigning them anatomical names. From the repository root,
run `node scripts/map-heart-parts.mjs --check` to compare the generated mapping with the cached source
and the distributed heart GLB. Omit `--check` to regenerate the JSON after verifying the source.
The body subset contains a single mesh for the stomach, each kidney and the bladder.

The organ inspector loads `bodyparts3d-organ-context.glb` on entry. It groups 20 unmodified geometries
by 13 source FMA concepts. Each view distinguishes the primary organ from independently selectable
neighbors. The stomach, kidneys and bladder still have one mesh each.
Run `node scripts/build-bodyparts3d-organ-context.mjs --check` to verify the generated asset and its
adjacent manifest against the pinned source archive and index. Omit `--check` to regenerate both files.

The brain atlas loads `bodyparts3d-brain.glb` on entry. It preserves the 59 FJ meshes of
`FMA50801` (322,262 triangles) in native coordinates, with exact position/normal indexing
and unit-length normals. The adjacent manifest records the pinned input hashes and the selectable
PART-OF concepts. Run `node scripts/build-bodyparts3d-brain.mjs --check` under Node 22 to verify
both outputs. [Brain atlas and simulation notes](../research/BRAIN_SIMULATION.md).

## Body systems and circulation

The home viewer loads one layer at a time alongside the 397 kB body envelope. The [systems manifest](../../public/assets/anatomy/systems/manifest.json) records the distribution of 2,234 meshes, their source FMA concepts and FJ identifiers. It also records search groups derived from composition tables. These links help locate elements associated with the liver and lungs, whose surfaces are partial in these data.

The generator retains native coordinates and compares all vertex data shared by the two archives. Simplification locks the boundaries. Materials help users distinguish the layers. The envelope, original heart model and other references remain available in their respective views.

To reproduce the files, place `isa_BP3D_4.0_obj_99.zip`, `isa_element_parts.txt`, `partof_BP3D_4.0_obj_99.zip` and `partof_element_parts.txt` in `.cache/anatomy-sources`. The script checks their SHA-256 hashes. [BodyParts3D downloads](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html).

```bash
python3 -m pip install remotezip==0.12.6 tifffile==2026.11.26 numpy==2.5.5 scipy==1.18.1 scikit-image==0.25.2
python3 scripts/prepare-erythrocyte.py
node scripts/build-bodyparts3d-systems.mjs --check
```

Run Python in a virtual environment and use Node 22 with the locked dependencies. Omit `--check` to regenerate the GLBs, manifest and paths. Preprocessing fetches only the experimental TIFF archive member and verifies its SHA-256. The viewer enlarges the normalized erythrocyte model to illustrate motion. [Microscopy volume record](https://doi.org/10.5281/zenodo.7031924).

The paths are polylines derived from sections of BodyParts3D meshes. Connections between parts, passage through valves and capillary exchange are schematic. Playback follows the right heart, pulmonary artery and pulmonary veins to the left heart, then the aorta and systemic venous return. Speed and color illustrate motion and relative oxygenation for teaching purposes. [Circulatory Pathways, OpenStax](https://openstax.org/books/anatomy-and-physiology-2e/pages/20-5-circulatory-pathways).

## 3D body atlas

The 3D atlas indexes 2,234 BodyParts3D parts and 133 surfaces from ten HRA references. Landmarks organize access by region. Search covers the full catalog by name or identifier, and selections reuse the home canvas. BodyParts3D groups reflect IS-A and PART-OF membership. Navigation between subsets uses PART-OF relations between modeled concepts. The landmarks in the left panel aid navigation. FMA and UBERON mappings come from the published tables. Unmapped HRA nodes retain their original technical names.

The added references cover lobes and bronchi, the liver and its segments, a knee, a mesenteric lymph node, a palatine tonsil, the uterus, both ovaries and both uterine tubes. After converting units and axes, the viewer preserves each HRA model's coordinate frame. The BodyParts3D body, surface profiles and HRA references come from distinct sources. System coverage varies with available data.

Opening the atlas requests the index. It reuses existing BodyParts3D layer GLBs and fetches each individual HRA GLB when opened. Composite BodyParts3D views temporarily merge triangles by layer and map triangles back to selection IDs. HRA views retain materials per part. The initial lung, liver and knee views prioritize volumes that aid framing. Users can select the remaining parts in the details panel.

With the Systems GLBs available, put `partof_inclusion_relation_list.txt` next to the composition tables in `.cache/anatomy-sources`. Generate or check the catalog and new models from the repository root using Node 22.

```bash
node scripts/build-body-exploration.mjs --download
node scripts/build-body-exploration.mjs --check
```

`scripts/body-exploration-hra.json` pins HRA versions and source file checksums. `--download` retrieves the three files for a reference only when missing from the cache. `--check` compares outputs byte for byte. [HRA reference objects](https://humanatlas.io/3d-reference-library) · [Exploration catalog](../../public/assets/anatomy/exploration/catalog-v1.json).

### Female and male bodies in context

The atlas opens with the HRA United v1.10 Visible Human assemblies. The catalogs contain 948 surfaces for the female reference and 918 for the male reference. Selecting a body loads its envelope and an overview of 451 or 453 parts respectively, then detailed layers on demand. Filters and results follow the active reference. Choosing BodyParts3D opens its own body and 2,234 native parts. [Female assembly](https://purl.humanatlas.io/ref-organ/united-female/v1.10) · [Male assembly](https://purl.humanatlas.io/ref-organ/united-male/v1.10).

The generator applies source assembly matrices, then converts axes and units for the viewer. It checks that each overview part's center lies within the corresponding body's bounds. Selection preserves the envelope and part locations. Regional zoom and isolation change framing and visibility. The renderer maps triangles grouped by material back to their source IDs to preserve selection and annotations.

Reproductive structures follow the contents of each assembly. The nonpregnant female view excludes eight placental surfaces. The male HRA reference includes the prostate and genital ducts, with coverage varying by organ. Both HRA assemblies have incomplete arms, peripheral skeletons and some digestive organs. Users can inspect BodyParts3D data in their native frame. The atlas serves educational purposes.

```bash
node --max-old-space-size=4096 scripts/build-visible-human-context.mjs --download
node --max-old-space-size=4096 scripts/build-visible-human-context.mjs --check
```

Source files stay in `.cache/anatomy-sources/hra`. The generator verifies each object's license, version, declared URLs and SHA-256 checksums for models and tables. [Female catalog](../../public/assets/anatomy/visible-human/female-v1.10.json) · [Male catalog](../../public/assets/anatomy/visible-human/male-v1.10.json).
