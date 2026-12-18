# M0 render repair and visual validation

Date: 2026-11-21  
Scope: M0 technical demonstrator only

## Root cause

Firefox opened the Next.js development server through its LAN address. Next.js rejected the cross-origin development requests for `/_next/hmr`. The WebSocket and the dynamically imported `HeartScene` client chunk did not complete. The page therefore kept displaying the dynamic loading fallback indefinitely.

The BodyParts3D GLB was not the cause. It was served with HTTP 200, `Content-Type: model/gltf-binary`, a content length of 7,473,564 bytes, and the same SHA-256 checksum as the repository file. Its parsed scene contains 83 meshes with non-empty bounds.

## Repair

- Allow-listed the observed LAN development origin in `next.config.ts`.
- Replaced the unbounded loading fallback with explicit `loading`, `ready`, and `error` states, a 15-second deadline, and a retry action.
- Removed the remote HDR environment from the critical rendering path.
- Added a WebGL-created signal and a GLB-ready signal with visible mesh counts.
- Kept orbit rotation and wheel/pinch zoom while improving framing, lighting, and material readability.
- Preserved BodyParts3D attribution and clearly marked unavailable M1 features as disabled.

## Executed validation

Runtime: Node 22.23.1, npm 10.9.8.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript | PASS | `npm run typecheck` |
| Unit/integration tests | PASS | 3 files, 3 tests |
| Lint | PASS | `npm run lint` |
| Production build | PASS | Next.js static route generated |
| GLB parsing | PASS | 83 total and 83 visible meshes; non-empty bounds |
| Firefox localhost | PASS | Model ready (translated status), WebGL active, 83 meshes |
| Firefox LAN address | PASS | Model ready (translated status) after origin repair |
| Chrome | PASS | Model ready (translated status); actual canvas rendered |
| Responsive narrow viewport | PASS | viewer prioritized; side panels removed without overlap |
| Rotation | PASS | drag produced a visibly different anatomical view |
| Zoom | PASS | wheel input changed camera distance |
| npm production audit | NOT RUN | network disclosure to npm registry was not authorized |

The first local validation attempt failed before running project checks because the shell selected Node 14 with npm 10. The complete suite was then executed successfully under the required Node 22 runtime.

## Remaining limits

- This remains an M0 demonstrator and is not a medically reviewed product.
- Selection, isolation, transparency, annotations, guided learning, and cardiac animation remain disabled and were not implemented.
- Set `ANATOMIA_DEV_HOST` in `.env.local` to the development hostname when testing through the LAN.
- The screenshot validation used development mode, so the Next.js development badge can appear; it is not part of the production build.
- A production dependency audit remains pending explicit authorization to send the dependency manifest to the npm registry.
