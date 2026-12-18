# M1 performance budgets and measurement protocol

**Status — PENDING APPROVAL.** All thresholds below are proposals. Measurements and validation are pending.

## Proposed reference profiles

| Profile | Device and browser | Connection | Purpose |
|---|---|---|---|
| Low end | 2022–2023 Android device, 4 GB RAM, current Chrome, midrange GPU | 10 Mbit/s, 100 ms RTT | Proposed minimum |
| Target mobile | iPhone 13, current Safari | 20 Mbit/s, 50 ms RTT | Proposed typical mobile use |
| Target desktop | 2022 laptop, 8 GB RAM, integrated GPU, current Chrome/Firefox | 50 Mbit/s, 20 ms RTT | Proposed typical desktop use |
| High-end desktop | Apple Silicon or dedicated GPU, current Safari/Chrome | 100 Mbit/s | Comparison only |

Record physical devices in `docs/qa/DEVICE_INVENTORY.csv`. A device counts as available only when its record includes an owner and verification date.

## Proposed budgets

| Metric | Low end | Target mobile/desktop | Source |
|---|---:|---:|---|
| Compressed initial JavaScript | ≤ 350 kB | ≤ 300 kB | Production network trace |
| Initial 3D asset transfer | ≤ 12 MB | ≤ 10 MB | Resource Timing |
| First UI render | ≤ 2.5 s | ≤ 1.5 s | Performance API mark |
| Visible, interactive model | ≤ 8 s | ≤ 5 s | `first_useful_frame` |
| Median FPS during orbit | ≥ 30 | ≥ 50 | rAF, p50 and p5 |
| p95 frame time | ≤ 33.3 ms | ≤ 20 ms | rAF |
| p95 interaction latency | ≤ 150 ms | ≤ 100 ms | Event Timing and next frame |
| Longest task | ≤ 200 ms | ≤ 100 ms | Long Tasks API |
| Draw calls | ≤ 250 | ≤ 150 | `renderer.info.render.calls` |
| Initially visible triangles | ≤ 750k | ≤ 500k | `renderer.info.render.triangles` |
| Memory | Report usage, crashes and persistent growth are failures | Report usage | Protocol below |

## Common measurement conditions

1. Build for production from a clean checkout using `npm ci && npm run build`.
2. Serve the same artifact. Record the commit, asset SHA, Node version, browser, OS and WebGL renderer.
3. Close resource-intensive applications and disable extensions and power saving. Record any limitations.
4. Fix viewport, DPR and orientation for each scenario.
5. Use a cold cache for loading and a warm cache for interactions. Report them separately.
6. Run one uncounted warm-up and five repetitions. Report the median, p5, p95 and raw values. Document each outlier exclusion.
7. Use network emulation for repeatable CI runs. Each supported profile also requires a real device.

## Reproducible scenarios

### LOAD-01 — Cold load

- Start a fresh browser context with caches and service workers cleared. Apply the network profile before navigation.
- Capture `viewer_load_start`, `asset_fetch_end`, `asset_parse_end`, `asset_gpu_upload_end` and `first_useful_frame`.
- Record `first_useful_frame` only with a verified asset, a nonempty frame, active controls and a nonempty bounding box.

### ORBIT-01 — FPS

- Wait 2 s after `READY`.
- Replay a timestamped 10 s path at 60 samples/s. Sweep 360° in azimuth at constant elevation and distance.
- Capture every `requestAnimationFrame` interval. Report p5 and median FPS and p50 and p95 frame times.

### INTERACT-01 — Selection and camera

- Replay 30 known selections followed by 10 framing actions, spaced 500 ms apart.
- Measure from the input event to the first frame showing the selection or camera change.
- Report p50 and p95 latency, errors, dropped frames and long tasks.

### MEMORY-01 — Stability

- Establish a baseline after `READY`. Control garbage collection only when the tool supports it.
- Repeat 20 cycles of load → orbit → select → dispose.
- Capture `renderer.info.memory`, texture and geometry counts, JS heap where exposed, and process memory through browser tools. Exact GPU memory measurements require a dedicated API.
- Fail if Three.js counters grow after each disposal or show continued monotonic growth over the last five cycles. Absolute limits depend on the approved device inventory.

## Result format

Each run produces an immutable JSON record with schema version, scenario, commit, asset SHA, QA profile, OS, browser, GPU/renderer, viewport/DPR, network, raw values, aggregates, errors and timestamp. Store it as a CI/QA artifact. Network telemetry requires a separate decision.

Exceeding an approved budget blocks M1 completion unless a signed exception applies. Budgets stay `PENDING` until approval and become `VERIFIED` only after measurement on the selected matrix.
