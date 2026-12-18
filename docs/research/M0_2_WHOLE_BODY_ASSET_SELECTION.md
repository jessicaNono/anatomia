# M0.2 — Whole-body asset selection

**2026-11-21 · Preliminary recommendation.** M1 integration requires separate authorization.

## Proposed decision

Use the BodyParts3D 4.0 **PART-OF 99%** archive as the reference candidate for the first whole-body prototype. Concept `FMA20394` (`BP9297`, *human body*) references exactly the 1,258 `FJ…` element identifiers listed for this archive. This deterministic correspondence supports initial scene assembly and an explicit body → system → organ → element relationship.

Anatomical approval, visual quality assessment and M1 authorization remain outstanding. M0.2 excluded importing the complete geometry archive into the repository.

## Verified evidence

On 2026-11-21, the team downloaded four official tables from `LATEST` and inspected them while preserving the M0 assets.

| Table | Entries | Observed SHA-256 |
| --- | ---: | --- |
| `isa_parts_list_e.txt` | 2,905 concepts + header | `ab7796deedd49205e77f3609a1cb8c53e2bbee14ecb5c9a6ca05227469780513` |
| `isa_element_parts.txt` | 29,549 relations + header | `a3de74423f943b0d724ae8f59b3a817f87c423a544f8db98113b1980817cbeaf` |
| `partof_parts_list_e.txt` | 1,368 concepts + header | `9224080557053e6f1322f1e13ab27f0ecde0db19bb3b505f0631afad230eeebd` |
| `partof_element_parts.txt` | 17,943 relations + header | `3f5f6df1028eb122b30de77c711597b6bb8e5541658e5985859fd228adbf88ea` |

The provider lists two OBJ archives with a stated polygon reduction of 99%.

| Variant | Published size | Published elements | Assessment |
| --- | ---: | ---: | --- |
| PART-OF | 62 MB (64,888,505 bytes observed in M0) | 1,258 | **Whole-body candidate** — `FMA20394` covers all 1,258 elements |
| IS-A | 136 MB | 2,234 | Additional concepts requiring a mapping and duplicate audit before use |

### Official sources

- https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html
- https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html
- https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html

## Known quality and limitations

- Individual CAD-generated OBJ meshes lack PBR materials, textures, declared LODs, rigs, morph targets and animation.
- The published 99% reduction is aggressive and may account for faceted outlines or organs. Treat the archive as a reduced source.
- Representation IDs (`BP…`), concepts (`FMA…`) and files (`FJ…`) serve different roles. Preserve their identity independently of GLB node names.
- A COMPOUND consists of ELEMENTs. The provider supplies the constituent meshes separately. Conversion must preserve the elements, transforms and provenance.
- The exact archive still requires inspection for overlaps, internal surfaces, seams, normals, degenerate geometry, asymmetry and missing structures.
- The dataset represents one adult male reference. Its coverage excludes variation across sex, age, body shape and pathology. Medical validation remains outstanding.

## Conversion required before M1

1. Pin the source archive URL, size, SHA-256 and license.
2. Validate the ZIP, inventory every OBJ and reconcile 100% of the expected `FJ…` identifiers.
3. Produce a nondestructive geometry report covering bounds, vertices, triangles, normals, components, open or degenerate surfaces and empty files.
4. Convert to glTF/GLB with a stable node per element and a separate manifest.
5. Apply compression and LOD processing only to derived copies. Retain the verifiable original.
6. Automatically compare bounds, orientations, element counts and IDs before and after conversion.
7. Obtain the anatomical lead's review of visible groupings before publication.

## Alternatives and decision

- **IS-A 99%** — Consider for concepts missing from PART-OF. Each addition requires explicit spatial equivalence and duplicate checks before merging.
- **Z-Anatomy** — Targeted secondary source only after an object-by-object license and ShareAlike audit.
- **NIH 3D** — Each entry requires a confirmed license for the exact file.

## M0.2 asset decision

**CANDIDATE IDENTIFIED, FINAL SELECTION STILL OPEN.** The PART-OF 99% documentation supports provenance and identifier consistency. Final selection requires whole-body geometry inspection, anatomical review and a performance prototype separate from the functional M1 codebase.
