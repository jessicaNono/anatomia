# Cell atlas

The **Cells** tab links the heart and brain to two human microscopy samples. Markers follow the BodyParts3D organs as the body rotates. Selecting a sample loads a micrometer-scale mesh on demand in the same viewer. The details panel lists its source and dimensions.

| Sample | Source and identifier | Triangles, source → web | GLB license |
|---|---|---:|---|
| Left ventricular cardiomyocyte | Greiner et al., v3, `human/test/labels/160129_2.nrrd`, label 315 | 780,268 → 48,000 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Temporal cortex pyramidal neuron | H01, `20210601/c3`, segment `5390777283`, LOD 1 | 3,380,526 → 128,495 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

The cardiomyocyte comes from a confocal microscopy annotation. The label lies entirely within the volume and contains 4,487,250 voxels. Table 1 of the paper reports an isotropic voxel size of 0.2 µm for the corresponding human dataset. [Version 3 data](https://doi.org/10.5281/zenodo.16362349) · [Paper](https://doi.org/10.1113/JP288557).

The neuron matches the segment in the published viewer state for Figure 2D. The model shows processes reconstructed within the acquired volume. Volume boundaries and segmentation errors may affect their continuity. [Figure 2D viewer state](https://storage.googleapis.com/h01-release/assets/neuroglancer_states/20210601/figs/fig2d.json) · [H01 data](https://h01-release.storage.googleapis.com/data.html) · [Paper](https://doi.org/10.1126/science.adk4858).

The markers provide anatomical context. Both samples come from sources independent of the BodyParts3D reference body. The displayed dimensions are the side lengths of the web mesh's bounding box along the source axes. Color is a visualization choice. The models support educational observation and lack medical validation for this use.

## Reproduce the models

Run these commands from the repository root using Node 22, the locked npm dependencies and Python 3.13 in a virtual environment.

```sh
python -m pip install numpy==2.5.5 scipy==1.18.1 scikit-image==0.25.2 pynrrd==1.1.3 cloud-volume==12.16.2 remotezip==0.12.6
python scripts/prepare-cell-meshes.py --fetch
node --max-old-space-size=4096 scripts/build-cell-atlas.mjs --check
npm test
```

The Python script checks SHA-256 hashes, decodes the cardiac segmentation (about 1 GiB for the volume) and converts the neuron from nanometers to micrometers. The download cache stays local. The Node script builds GLBs from centered, simplified surfaces. It applies a root scale factor of 10⁻⁶ to express glTF distances in meters. Omit `--check` to regenerate the distributable files and manifest.

The [manifest](../../public/assets/anatomy/cells/manifest.json) records derivations, identifiers, dimensions, file sizes, simplification metrics and SHA-256 checksums. The GLBs ship with their [license notice](../../public/assets/anatomy/LICENSE.md#human-microscopy-cell-models).

## Verification

- Acquisition with an empty cache and GLB reconstruction with `--check` succeeded.
- Type checking, linting, all 39 Vitest tests and the static build passed on Node 22.
- In Firefox on macOS, both markers opened their samples and returning restored the body view. In Chrome, rotation moved the anchors, interactions changed the rendered canvas, and retry loaded a mesh after a simulated network failure.
- Chrome touch emulation confirmed that the brain marker and details panel were usable. Control placement was checked at 320, 390 and 768 px in French, English and German.
