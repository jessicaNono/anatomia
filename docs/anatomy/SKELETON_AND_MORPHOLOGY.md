# Skeleton and adult morphology

The home viewer offers **Organs**, **Skeleton** and **Morphology** modes and a reference body selector. All three modes share the WebGL scene. In **Organs**, **Bones in body** overlays a BodyParts3D skeletal subset on the original body's skin and organs. The browser processes profile inputs locally.

## Skeletal overlay in the original body

The GLB combines 138 elements of the official *skeleton (in vivo)* compound (FMA23876), including cartilage and discs, with 18 long bones or foot bones identified in the FMA20394 body compound. All 156 elements retain their FJ identifiers and native coordinates from the BodyParts3D 4.0 PART-OF archive used for the original body. Simplification targets 0.7 mm and preserves open boundaries. The automated check verifies that each bounding box lies inside the body envelope's bounding box. The overlay supplies partial landmarks. **Skeleton** offers detailed selection for the female and male references. [Overlay manifest](../../public/assets/anatomy/bodyparts3d-skeletal-overlay.manifest.json) · [Official BodyParts3D archive](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html).

## Skeletons

Both models come from the same BoneHub dataset. The source describes the male reference as 39 years old, 180 cm and 90 kg, and the female reference as 59 years old, 157 cm and 88 kg. Several individual factors may account for geometric differences between the two subjects. The sixth lumbar vertebra in the female reference is a specimen-specific variant. [BoneHub description and limitations](https://huggingface.co/datasets/BoneHub/visible-human-3d-models/blob/9cdfccfc74a42ea657c2adf055513e6371239f49/README.md) · [Visible Human source publication](https://doi.org/10.1038/s41597-022-01905-2).

The application exposes every label in the pinned release, 142 for the male reference and 143 for the female reference. Coverage extends from skull to feet. The dataset groups phalanges by finger or toe, the maxilla with the skull and the coccyx with the sacrum. The scans show incomplete elbows, omit the hyoid and lack separate segments for the auditory ossicles. Showing all 206 bones individually would require additional verified segmentations.

The GLBs are approximately 6.02 and 6.73 MB. They retain the native millimeter coordinate frame. Meshopt simplification preserves open boundaries and uses a target error of 0.6 mm. This value is a geometry conversion setting. BoneHub supplies its own identifiers. [Manifest](../../public/assets/anatomy/visible-human-skeleton.manifest.json).

## Morphology

The parametric view uses Anny 0.6.2 adult meshes. Input ranges are 18–90 years, 140–210 cm and 25–230 kg. The achievable weight range depends on the reference, age and height. The view displays an estimated weight and flags any adjustment to the nearest feasible limit. [Anny publication and calibration](https://arxiv.org/html/2511.03589v3) · [Shape parameterization](https://naver.github.io/anny/build/shape_parameterization.html).

The calculation interpolates the rest shape using the authors' age calibration and scales the surface to the requested height. It then searches for a body shape parameter by comparing the target mass with a volume-based estimate at Anny's fixed density of 980 kg/m³. The muscle coefficient is fixed at 0.125 to obtain a usable range of shapes. This modeling choice has no physiological measurement behind it. People with the same measurements can have different body shapes. The calculation applies only to the parametric surface. [Manifest and calibration](../../public/assets/anatomy/anny-adult.manifest.json).

## Reproduce the models

```sh
python3 scripts/fetch-bonehub-stl.py
node scripts/build-bonehub-skeleton.mjs --check
# Use the BodyParts3D 4.0 PART-OF archive and table from the organ pipeline.
node scripts/build-bodyparts3d-skeletal-overlay.mjs --check
# Run in a dedicated Python environment with anny==0.6.2 and torch==2.15.0.
python scripts/build-anny-morphology.py --check
```

The first script fetches only the 285 STL files from the pinned release, verifies sizes and SHA-256 checksums, and keeps inputs outside Git. Omit `--check` to rebuild the files. The Anny generator compares interpolation with an independent evaluation of the exported grid. Platform checks cover GLBs, labels, height and mass parameters, and selection of the intended element. [Attributions](../../public/assets/anatomy/LICENSE.md).
