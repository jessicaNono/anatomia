# Anatomical asset and licence register

Verified on 2026-11-21. This is an engineering record, not legal advice. A licence is recorded at
the dataset or individual-entry level; hosting by a public institution is not treated as permission.

| Source | Scope inspected | Licence evidence | Formats / structure | Redistribution constraints | Governance decision |
|---|---|---|---|---|---|
| BodyParts3D 4.0, DBCLS | Whole adult male reference anatomy and PART-OF heart | Provider licence page, updated 2025-02-27: CC BY 4.0; requested attribution quoted below | OBJ atomic meshes; FMA IDs; IS-A and PART-OF hierarchies; compound-to-element tables | Attribution, licence link, modification notice; no share-alike on the current provider page | **Primary source for M1.** Retain version, checksums, mapping, attribution and transformation history. |
| Z-Anatomy human male | Blender atlas derived principally from BodyParts3D, plus other sources | Repository `License.txt` / README: CC BY-SA 4.0 for Z-Anatomy content; explicit upstream attribution list | `.blend` packaged in ZIP; thousands of named objects; TA2 terminology and multilingual content | Attribution + ShareAlike. Included/reference items have heterogeneous terms, including CC BY-NC / CC BY-NC-SA for kidney and inner ear | **Targeted secondary source only.** Each import requires an individual record and distribution decision. |
| NIH 3D platform | Repository / conversion service | NIH 3D terms: licence varies per entry; visitor must review each file | GLB, STL, X3D, WRL; DICOM and scientific inputs; entry versioning | Entry-specific licence and attribution; platform does not guarantee contributor rights or scientific accuracy | **Blocked until the exact file's license is confirmed.** NIH hosting alone is insufficient. |
| NIH 3D `3DPX-000900`, Heart (CT), v3 | CT-derived CAD heart | Entry shows an empty `Licensing:` field in the rendered record inspected | Downloadable output, web viewer; internal segmentation not documented on the public record inspected | Unknown until entry licence, attribution and source-data details are obtained | **Blocked.** Do not download or redistribute. |
| NIH 3D Heart Library / `3DPX-007801` | MRI-derived congenital/paediatric case models; example is a 6-week-old normal heart myocardium version | Collection says models are peer-reviewed; entry rendered with empty `Licensing:` field | Multiple printable/web outputs; blood-pool or myocardium segmentation depending on entry | Patient/case specificity; entry licence still required; educational accuracy does not imply redistribution rights | **Research candidate only.** Not a normative adult heart and not cleared for redistribution. |

## Required BodyParts3D attribution

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Official evidence:

- https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html

## Z-Anatomy caution

Z-Anatomy's repository declares CC BY-SA 4.0 and lists BodyParts3D provenance. It also lists
included/adapted references with different terms, including non-commercial licences for an inner-ear
model and a kidney model. Therefore, “Z-Anatomy is CC BY-SA” is not enough to approve every object in
the archive. M1 requires an object-level inclusion list and a clean export profile.

Evidence: https://github.com/Z-Anatomy/Models-of-human-anatomy

## NIH 3D rule

NIH 3D explicitly states that entry licences vary and that visitors must review the terms attached to
each file. Its terms also state that custom illustrations are not guaranteed scientifically accurate.

Evidence:

- https://3d.nih.gov/terms
- https://3d.nih.gov/faqs
- https://3d.nih.gov/entries/900
- https://3d.nih.gov/collections/heart-library
- https://3d.nih.gov/entries/7801

## Retained M0 derivative

| Field | Value |
|---|---|
| Asset ID | `bodyparts3d-heart-partof-v4` |
| Concept | `FMA7088` — heart / *Cor* |
| Source | BodyParts3D 4.0, PART-OF 99% OBJ archive |
| Source archive | 64,888,505 bytes, SHA-256 `9fbc713fffeee924a5a657d9813d84d7eb957bded63adb854931dd5e3eb61c97`, ZIP test passed |
| Composition index | `partof_element_parts.txt`, SHA-256 `3f5f6df1028eb122b30de77c711597b6bb8e5541658e5985859fd228adbf88ea` |
| Element count | 83 |
| Distributed file | `public/assets/anatomy/bodyparts3d-heart.glb` |
| GLB SHA-256 | `7d50a7f0017ac78dafc5eb6ca39b58b2ff5447afd58d0b1dc3f4030f26df4c1f` |
| Changes | FMA7088 extraction, scene assembly, OBJ-to-GLB conversion and runtime materials |
| Scientific status | Unreviewed, medical approval outstanding |
| Redistribution | CC BY 4.0 with attribution, license link and modification notice |

These hashes describe the files retrieved from the official URLs on 2026-11-21. Use them to detect subsequent changes. Check the current license again whenever downloading a new copy.

## M0.2 whole-body candidate — assessment only

| Field | Value |
|---|---|
| Candidate concept | `FMA20394` / `BP9297` — human body |
| Proposed source | BodyParts3D 4.0 PART-OF OBJ, published reduction of 99% |
| Verified composition | 1,258 unique `FJ…` identifiers covering all published archive elements |
| Evidence | `partof_parts_list_e.txt` and `partof_element_parts.txt`, hashes recorded in the M0.2 report |
| Binary status | Archive previously verified in M0. M0.2 created or added no whole-body GLB. |
| Scientific status | Review and approval outstanding |
| Decision | Candidate only. Integration requires geometric inspection and an M1 GO decision. |

## System layers and experimental erythrocyte (December 4, 2026)

| Derivative | Verified input | Redistribution and changes |
|---|---|---|
| Anatomical `systems/*.glb` files | BodyParts3D 4.0 IS-A and PART-OF, 2,234 distinct FJ IDs. The 142,717,267-byte IS-A ZIP archive passed the CRC check. | CC BY 4.0, DBCLS attribution, simplified meshes, recomputed normals and illustrative colors. |
| `systems/erythrocyte.glb` | Confocal volume `obj/0.00_discocyte000136.tif` from Zenodo release 7031924, distributed by Waibel et al. | CC BY 4.0 for this release. Isosurface extraction, size normalization and simplification. Credit Waibel et al. and Simionato et al. for the original microscopy. |

The [manifest](../../public/assets/anatomy/systems/manifest.json) records input and output SHA-256 hashes, FJ/FMA mappings and modifications. The [notices](../../public/assets/anatomy/LICENSE.md) provide redistribution credits. Coverage is partial and the content serves educational purposes. [BodyParts3D license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [Erythrocyte dataset](https://doi.org/10.5281/zenodo.7031924).

## HRA organ references (December 11, 2026)

The ten imported versions come from the HuBMAP Human Reference Atlas 3D reference library. The script verifies the exact GLB and mapping table URLs in the versioned digital object, the declared CC BY 4.0 license and SHA-256 hashes. Derivatives retain source node identifiers. Individual credits and modifications appear in the details panels and exploration catalog. [HRA library and license](https://humanatlas.io/3d-reference-library) · [Distributed catalog](../../public/assets/anatomy/exploration/catalog-v1.json) · [Redistribution notices](../../public/assets/anatomy/LICENSE.md).

HuBMAP publishes the **United Female and United Male v1.10** assemblies under CC BY 4.0. Both bodies reuse node placements from their respective GLBs. The distributed catalogs record sources, input and output hashes, credits and modifications. [Female object](https://purl.humanatlas.io/ref-organ/united-female/v1.10) · [Male object](https://purl.humanatlas.io/ref-organ/united-male/v1.10) · [Notice](../../public/assets/anatomy/LICENSE.md#visible-human-body-contexts).
