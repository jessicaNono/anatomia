# M1 automated test plan

**Status — PENDING APPROVAL.** The scenarios below describe planned work. Execution remains outstanding at this milestone.

## Required coverage

| Area | Unit | Component | Browser |
|---|---|---|---|
| Loading, cancellation and retry | States and errors | Accessible UI | Network failure, invalid GLB, retry |
| Future selection | Mapping, hit testing, clear | Panel and selected state | Pointer, touch, keyboard, background |
| 3D navigation | Limits and camera math | Accessible controls | Orbit, zoom, recenter |
| Camera changes | Snapshots and interruption | Reduced motion | Structure framing, interruption, restore |
| GPU and disposal | Shared references | Unmount and remount | Cycles and context loss |
| Provenance | Manifest, license, hash | Visible attribution | Every loaded asset |
| Visual regression | N/A | Deterministic states | Desktop and mobile snapshots |
| Performance | Aggregators | Instrumentation | LOAD-01, ORBIT-01, INTERACT-01 |

## Unit tests with Vitest

- Validate the manifest, allowed license and integrity.
- Resolve `structureId ↔ nodeName` and detect orphans, duplicates and unmapped nodes.
- Test the state machine, ignored late results, cancellation and retry.
- Check typed errors, `recoverable` and the exclusion of sensitive information from `message`.
- Verify deterministic picking, selection and clearing while keeping Three.js references outside the UI.
- Test framing, zoom limits, snapshots, restoration and transition interruption.
- Check ID stability and mapping serialization.
- Check idempotent `dispose()`, shared resources and counters returning to zero.

## Component tests

- Announce determinate and indeterminate progress accessibly.
- Offer retry for recoverable errors. Handle fatal errors without substituting artificial anatomy.
- Test selection, deselection and keyboard focus.
- Exercise camera controls and `prefers-reduced-motion`.
- Keep attribution and provenance accessible.
- Unmount the canvas and check for leftover listeners, observers and timers.
- Verify that fallback panels work without WebGL.

## Browser tests with Playwright

The proposed matrix covers Chromium, Firefox and WebKit on desktop, plus a mobile WebKit viewport. Track physical devices separately in the QA inventory.

1. Load the real GLB and confirm the expected SHA, a nonempty frame and a console free of errors.
2. Select a known structure by pointer, keyboard and simulated touch. Verify `structureId`, styling, panel content and `clear` on background clicks.
3. Replay orbit, zoom and recentering. Compare camera matrices before and after within a numerical tolerance.
4. Frame a structure, interrupt the transition, restore a snapshot and test reduced motion.
5. Simulate 404, timeout, interruption, checksum mismatch and invalid GLB responses. Verify the code, UI and successful recovery with a single scene.
6. Force WebGL context loss and restoration where possible. Verify interaction suspension and disposal.
7. Repeat mount and unmount cycles and check resource counters.
8. Collect performance results while keeping budget approval separate.
9. Verify attribution and license for each asset actually loaded.

## Visual regression

- Take deterministic screenshots after loading, selection, errors and framing, including mobile viewports.
- Fix camera, DPR, background, lighting, locale and animation state. Set tolerances per browser.
- Version baselines with the commit and asset SHA, then obtain human review.
- A screenshot can detect a visual difference. Anatomical accuracy requires separate review.
- Require a reason for every baseline update. Disable automatic baseline regeneration in CI.

## Data and criteria

- Use simplified fixtures only in explicitly technical tests.
- Run at least one integration test with the real anatomical GLB.
- Combine DOM evidence, structure IDs, matrices, GPU counters, network and console observations with screenshots.
- All critical scenarios must pass on the approved matrix.
- Require zero unhandled console errors, promise rejections or context losses.
- Provenance, mapping and existing tests are mandatory CI checks.
