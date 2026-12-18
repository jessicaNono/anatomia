# M1 viewer interface contracts

**Status — PENDING APPROVAL.** These contracts resolve ambiguities identified during the final dossier review. M1 implementation requires separate authorization.

## Ambiguities resolved

- The previous `idle/loading/ready/error` lifecycle combined download, parsing, cancellation and disposal. The state machine below separates these stages.
- GPU cleanup needed explicit ownership, idempotency and sharing rules. The `SceneHandle` owns acquired resources and provides an idempotent `dispose()`.
- `ViewerError` supplies stable codes, recoverability and the underlying cause.
- Report progress in bytes when known. Otherwise use `indeterminate` and omit the percentage.
- A `requestId` and an `AbortSignal` invalidate earlier results, handling concurrent loads and late callbacks.
- Selection, framing and telemetry now have explicit preconditions, return values and behavior before `READY`.

## Shared types

```ts
type ViewerErrorCode =
  | "ASSET_NOT_FOUND" | "ASSET_NOT_AUTHORIZED" | "INTEGRITY_MISMATCH"
  | "NETWORK_ERROR" | "ABORTED" | "UNSUPPORTED_FORMAT" | "PARSE_ERROR"
  | "GPU_UNAVAILABLE" | "GPU_CONTEXT_LOST" | "MAPPING_MISMATCH"
  | "STRUCTURE_NOT_FOUND" | "INVALID_STATE" | "DISPOSED" | "UNKNOWN";

type ViewerError = {
  code: ViewerErrorCode;
  message: string;
  recoverable: boolean;
  cause?: unknown;
  assetId?: string;
  requestId?: string;
};

type LoadProgress = {
  phase: "fetch" | "verify" | "parse" | "upload_gpu";
  loadedBytes?: number;
  totalBytes?: number;
  indeterminate: boolean;
};
```

`message` is safe to display and excludes secrets and local paths. Keep `cause` in local diagnostics. Any transmission requires explicit action.

## State machine

```text
IDLE → FETCHING → VERIFYING → PARSING → UPLOADING_GPU → READY
          ↘ ABORTING → IDLE
          ↘ ERROR_RECOVERABLE → FETCHING | IDLE
          ↘ ERROR_FATAL → DISPOSING
READY → CONTEXT_LOST → READY (recovery verified) | ERROR_FATAL
READY | ERROR_* | IDLE → DISPOSING → DISPOSED
```

- Only one request is active. Each new `load()` cancels its predecessor before starting.
- Treat `ABORTED` as a cancellation in the UI.
- Scene-dependent commands return `INVALID_STATE` outside `READY`.
- Calling `dispose()` in any state, including repeatedly, always ends in `DISPOSED`.
- `DISPOSED` is terminal. Further use requires a new instance.

## AssetProvider

```ts
interface AssetProvider {
  resolve(assetId: string, signal: AbortSignal): Promise<Result<ResolvedAsset, ViewerError>>;
}
```

`ResolvedAsset` includes the URL, version, expected SHA-256 and size, license, attribution, units, axes and mapping version. The provider rejects assets without an authorized license policy. It operates independently of Three.js and treats the manifest as read-only.

## SceneAdapter and GPU ownership

```ts
interface SceneAdapter {
  load(asset: ResolvedAsset, options: { signal: AbortSignal; onProgress(p: LoadProgress): void }):
    Promise<Result<SceneHandle, ViewerError>>;
}

interface SceneHandle {
  readonly assetId: string;
  readonly root: THREE.Object3D;
  readonly nodeNames: ReadonlySet<string>;
  dispose(): void;
}
```

The handle owns geometry, materials and textures created specifically for the asset. A reference-counted registry releases shared resources only when the count reaches zero. The synchronous, idempotent `dispose()` detaches the root, removes listeners and observers, cancels tasks, destroys owned resources and render targets, and invalidates references. Define a cache policy for Drei and Three.js. Clearing a global cache requires an explicit operation.

Context loss suspends interactions. Announce recovery only after recreating resources and rendering a successful frame. Otherwise `GPU_CONTEXT_LOST` is fatal for the instance.

## AnatomyIndex

```ts
interface AnatomyIndex {
  structure(id: StructureId): Result<AnatomicalStructure, ViewerError>;
  bindings(id: StructureId, assetId: string): Result<readonly MeshBinding[], ViewerError>;
  structureForNode(assetId: string, nodeName: string): Result<StructureId, ViewerError>;
}
```

Use documented relations only. An unmapped node returns `MAPPING_MISMATCH` and cannot be selected silently.

## CameraController

All commands return a `Promise<Result<CameraSnapshot, ViewerError>>`. A new command interrupts the previous transition. `frameStructure` fails with `STRUCTURE_NOT_FOUND` when there is no visible binding. `restore(snapshot)` validates the projection, clipping and limits. With `prefers-reduced-motion`, transitions reach the same final state immediately.

Compute framing from the visible root's bounding box, then its bounding sphere, and both effective field-of-view angles. Account for the canvas's actual CSS dimensions, aspect ratio, space reserved for controls and an explicit margin. Call `fitVisibleRoot()` on the first READY state, on resize and on user request. Preserve structure geometry and transforms. Resizing can interrupt a camera transition. Preserve manual rotation and zoom unless the subject needs to be brought back into view.

## InteractionController

The controller accepts pointer, touch, keyboard and API input. It emits `hover`, `select`, `clear` and `focus` with a `structureId`, input source and monotonic timestamp. M1 supports a single selection unless a later decision changes this. Clicking the background emits `clear`. Ignore events during loading, disposal and context loss. UI components must never retain Three.js references.

## TelemetrySink

`TelemetrySink.record(event)` runs without blocking and must tolerate failures without disrupting the viewer. The default implementation stores events locally in memory. Events contain the scenario version, commit, asset SHA, QA profile and technical measurements. Exclude personal identifiers. Network transmission requires a separate privacy decision.

## Results and invariants

- `Result<T, E>` is `{ ok: true; value: T } | { ok: false; error: E }`.
- Show errors and allow recovery when `recoverable=true`. Never present fallback geometry as anatomy.
- Keep provenance and attribution accessible while the asset is visible.
- Keep educational content and translations outside the 3D engine's imports.
- Every transition, error and disposal call can be tested without a backend.
