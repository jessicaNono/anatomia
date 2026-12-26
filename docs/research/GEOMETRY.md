# Surface comparison

Use the verified [United male v1.10](../../public/assets/anatomy/LICENSE.md) GLB in `.cache/anatomy-sources/hra/united-male.glb` (see `scripts/build-visible-human-context.mjs --download --male --check`). Run `node scripts/research/geometry.mjs` to print hashes, vertices' frame, edge counts and sampled distances. The source world transform followed by +90° about X and a factor of 1000 puts both surfaces in the derivative's millimetre frame.

| Left surface | Triangles before → after | Components | Open edges | Native → web median / p95 mm | Web → native median / p95 mm |
| --- | --- | --- | --- | --- | --- |
| Renal artery | 1,734 → 930 | 1 → 1 | 54 → 54 | 0.0044 / 0.0298 | 0.0049 / 0.0312 |
| Outer cortex of kidney | 16,088 → 930 | 3 → 3 | 56 → 56 | 0.3082 / 0.7923 | 0.2975 / 0.7851 |

Each direction uses 512 area-weighted points (seeds 731 and 732 respectively) and nearest distances to all nondegenerate target triangles. Topology uses position welding at 0.00001 mm and vertex connectivity. Sparse sampling can miss local damage. The measurements describe simplification of these particular surfaces. No volume inferred from open meshes, no threshold of anatomical adequacy without task-specific review.
