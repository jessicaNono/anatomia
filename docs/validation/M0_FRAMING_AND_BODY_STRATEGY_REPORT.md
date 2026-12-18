# M0 adaptive framing and whole-body preparation

- **Date** — 2026-11-21
- **Branch** — `codex/m0-render-repair`
- **Scope** — M0 repair and preparatory documentation only

## Cause of the framing issue

The viewer imposed a minimum height of 500 px on the grid row and canvas. With the header, title, technical strip and spacing, a 600 px tall window could not fit the scene. The bottom of the canvas and heart extended beyond the viewport. The `Bounds` component observed the canvas but could not compensate for a canvas taller than the available space.

## Fix

- The application shell fills exactly `100svh` and contains desktop overflow.
- The center area uses `minmax(0, 1fr)` and removes the 500 px canvas minimum.
- Short windows use a more compact title, spacing and technical strip. The secondary note on the left disappears while provenance remains visible.
- The viewer fits the model's actual bounds with `Bounds.refresh().clip().fit()` on first render, whenever the canvas resizes and on request.
- The framing margin clears floating controls.
- **Recenter** restores the appropriate center and distance while retaining the user's orientation.

The fix preserved all 83 meshes, `FJ…_mesh` identifiers, transforms, geometry, normals and notices.

## Visual evidence from the session

1. Before, 1280 × 600 viewport — the heart was clipped at the bottom and the canvas exceeded the window height.
2. After, 1280 × 600 viewport — the entire heart and controls were visible.
3. After, 1280 × 900 viewport — the heart automatically enlarged to fill the available space.
4. Firefox Responsive Design Mode, 1280 × 600, DPR 1 — complete heart, READY, 83 meshes.
5. Chrome on macOS in a narrow window — complete heart, touch controls and recentering visible.
6. Rotation, zoom and recentering — manual orientation preserved and distance readjusted.

## Completed checks

| Check | Result |
| --- | --- |
| TypeScript | PASS |
| Vitest | PASS — 3 files, 4 tests |
| Lint | PASS |
| Next.js build | PASS |
| Actual GLB | PASS — 83 meshes, 83 normal attributes, 83 unique IDs |
| Recoverable error | PASS — alert and Retry button |
| Initial centering | Visual PASS |
| Resize 1280×600 → 1280×900 | Visual PASS |
| Manual recentering | Visual and component test PASS |
| Rotation and zoom | Visual PASS |
| Firefox on macOS 1280×600 | Visual PASS |
| Narrow Chrome on macOS | Visual PASS |
| Mobile 390×844 | Visual PASS |

## Preparing the target product

- `docs/product/FUTURE_BODY_EXPLORER_COMPOSITION.md` describes the whole-body layout.
- `docs/architecture/EXPLORATION_STATE_MODEL.md` defines the `BODY_OVERVIEW` to `ORGAN_RESTORING` state machine, responsibilities and three asset roles.
- The source comparison expanded without downloading or integrating assets.
- The roadmap distinguishes implemented M0.1 work from blocked M1–M4 milestones.

## Remaining limitations

- The faceted BodyParts3D heart lacks textures, a rig and morph targets.
- Recentering uses a conservative bounding sphere. Very elongated organs may leave extra space to prevent clipping.
- The height-constrained layout prepares for immersive fullscreen viewing. M0 exposed no new fullscreen mode.
- The future whole-body view still requires an authorized asset, measured LODs, stable mapping and anatomical review.
- Visible Human, Open Anatomy, AnatomyTOOL and BioDigital were research leads only. Each integration would require authorization.
