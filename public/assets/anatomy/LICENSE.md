# BodyParts3D asset notice

Source: BodyParts3D release 4.0 PART-OF mesh archive.

Attribution requested by the provider:

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

License: [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)

Changes: the FMA7088 element meshes were extracted from the provider's OBJ archive,
combined into one scene, converted to GLB, and assigned runtime presentation materials.
No claim of scientific or medical validation is made for this derivative.

`bodyparts3d-mvp.glb` uses the skin envelope, heart, stomach, kidneys and bladder from that release.
The [manifest](bodyparts3d-mvp.manifest.json) records the source identifiers, extraction, conversion and display changes.

`bodyparts3d-organ-context.glb` contains a separate selection from the same release. The corresponding
manifest records the 13 selected FMA concepts, 20 FJ meshes, source hashes, and output hash.
The OBJ data was converted to GLB with its original coordinates. The viewer assigns display materials.

`bodyparts3d-brain.glb` contains the 59 FJ elements of the `FMA50801` PART-OF concept.
Its manifest records the source files, checksums, FMA group memberships, and original-coordinate bounds.
Changes include subset extraction, exact position/normal indexing, unit-length normals, GLB conversion,
and display materials. [Provider notice about legacy embedded licences](https://dbarchive.biosciencedbc.jp/update_histories/180).

`bodyparts3d-skeletal-overlay.glb` contains 156 elements from the same release, including the
FMA23876 skeletal compound and 18 named limb bones. The source coordinates and FJ identifiers
are retained. Changes include vertex indexing, mesh simplification, recomputed normals and GLB
conversion. See the [output manifest](bodyparts3d-skeletal-overlay.manifest.json).

`systems/*.glb` contains the 2,234 distinct BodyParts3D 4.0 IS-A elements, including the 1,258
PART-OF elements. The circulatory view reuses a subset of 28 meshes. Changes include vertex
welding, simplification in native coordinates, normal recomputation, GLB conversion and color
coding. The FJ identifiers, FMA source mappings and checksums are recorded in the
[systems manifest](systems/manifest.json). [Official archive and tables](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html).

The [atlas](../../share/anatomia-atlas-v1.jpg) and [brain lab](../../share/anatomia-cerveau-v1.jpg)
link-preview images use these BodyParts3D 4.0 meshes. The images use custom framing, materials and
lighting, and carry the provider's attribution.

## Visible Human skeletons

The two `visible-human-skeleton-*.glb` files derive from Hamid Alavi and Malte Asseln (2026),
*Visible Human Full-Skeleton 3D Bone Models*, released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Their source is the aligned Visible Human CT release described by Andreassen et al. (2023).
Source coordinates and labels are retained. The geometry is indexed, simplified for the web and exported with new normals.
[BoneHub dataset and its coverage](https://doi.org/10.57967/hf/10464).
[Upstream data paper](https://doi.org/10.1038/s41597-022-01905-2).

## Anny adult surface profiles

The two `anny-adult-*.glb` files contain adult blend samples from Anny 0.6.2,
Copyright (c) 2025 NAVER Corp., under [Apache License 2.0](ANNY-APACHE-2.0.txt).
Anny uses MakeHuman / MPFB2 base assets under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
Changes include sampling only adult rest surfaces, packaging a glTF blend grid,
interpolating it in the viewer, and scaling to a requested stature.
[Source and licences](https://github.com/naver/anny/tree/v0.6.2#license).
[Brégier et al., Human Mesh Modeling for Anny Body](https://arxiv.org/abs/2511.03589).

## Human microscopy cell models

- **`cells/cardiomyocyte.glb`** derives from *A Deep Learning-Enabled Toolkit for the 3D Segmentation of Ventricular Cardiomyocytes*, v3, by Joachim Greiner, Fabio Frangiamore, Frédéric Sonak, Josef Madl, Thomas Seidel, Peter Kohl and Eva Rog-Zielinska. Changes include label extraction, isosurface reconstruction, centering, simplification, new normals, coloring and GLB conversion. Redistributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Original dataset](https://doi.org/10.5281/zenodo.16362349).
- **`cells/pyramidal-neuron.glb`** derives from H01, Shapson-Coe et al., Lichtman Lab at Harvard and Connectomics at Google, *A petavoxel fragment of human cerebral cortex reconstructed at nanoscale resolution*. Changes include merging the LOD 1 mesh fragments, unit conversion, centering, simplification, new normals, coloring and GLB conversion. Redistributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Original data and license](https://h01-release.storage.googleapis.com/data.html), [publication](https://doi.org/10.1126/science.adk4858).
- **`systems/erythrocyte.glb`** derives from the experimental `obj/0.00_discocyte000136.tif` volume in *Datasets for 3D shape reconstruction from 2D microscopy images* by Dominik Waibel, Niklas Kiermeyer, Scott Atwell, Bastian Rieck, Matthias Meier and Carsten Marr, using confocal images originally published by Simionato et al. Changes include isosurface extraction, centering, normalization to unit diameter, simplification, new normals, GLB conversion and illustrative circulation colors. Redistributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Licensed release](https://doi.org/10.5281/zenodo.7031924), [upstream microscopy dataset](https://doi.org/10.5281/zenodo.4670205).

The [cell manifest](cells/manifest.json) and [systems manifest](systems/manifest.json) record source identifiers, licenses and checksums. Dataset attribution and modification notices are also embedded in the cell GLB metadata.

## Whole body exploration

The BodyParts3D portion of the [exploration catalogue](exploration/catalog-v1.json) indexes the distributed systems meshes and the provider’s IS-A and PART-OF anatomy tables. It adds search, selected translations and a regional navigation guide. BodyParts3D, © The Database Center for Life Science, licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). [Source tables](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html).

The `exploration/*.glb` files derive from [HuBMAP Human Reference Atlas 3D Reference Objects](https://humanatlas.io/3d-reference-library), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kristen Browne and Heidi Schlehlein created the Visible Human reference organs used here. Li Yao and Kristen Browne created the mesenteric lymph node reference. The catalogue records the exact source versions, file URLs, label crosswalks, individual credits and SHA-256 checksums. Changes include baking the node transforms, converting metres to millimetres and Y-up to Z-up, vertex welding, simplification and recomputing normals. Each reference keeps its original relation between parts and is displayed separately from the BodyParts3D specimen.

## Visible Human body contexts

The `visible-human/` packs derive from **3D Reference Organ Set for United, Female and Male, v1.10**, by Kristen Browne and Heidi Schlehlein, HuBMAP Human Reference Atlas. They are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The derivative retains the original assembly transforms and distributes simplified meshes in an overview, a skin envelope and anatomical system packs. Display colors and normals were changed. The female overview covers the nonpregnant context and omits the placental assembly. The catalogues record source versions, label crosswalks, changes and SHA-256 values. [Female source object](https://purl.humanatlas.io/ref-organ/united-female/v1.10), [male source object](https://purl.humanatlas.io/ref-organ/united-male/v1.10), [female catalogue](visible-human/female-v1.10.json), [male catalogue](visible-human/male-v1.10.json).

## Kidney cell-type evidence

Sanjay Jain, M. Todd Valerius, Yongqun He, Tarek El-Achkar, Michael Eadon and Jeffrey Spraggins. [HRA ASCT+B Kidney v1.3](https://doi.org/10.48539/HBM944.SVLH.825), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas abbreviates the structure path and cell label from CSV record 13 (header at record 11). The row has no individual article DOI. This is a table association, with no transfer of specimen coordinates. Run `python3 scripts/research/check-kidney.py` from the repository root to verify the metadata and file digest.
