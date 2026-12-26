# Replaying anatomical observations

Use **3D view · local file** in the atlas information panel to download a JSON file or open one. Use HTTPS or localhost for Web Crypto. The file pins the parsed catalogue (SHA-256 of JSON.stringify), reference and coordinate frame. It stores semantic focus via the target, selected part and framing flags, the ordered visible mesh keys, outline setting, a unit orbit direction and a normalized zoom between the existing near and far orbit limits. The centre is reconstructed from the same bounding boxes. Responsive framing can change pixel size. Navigation history, theme and user identity are excluded.

The browser accepts only known bundled references and exact catalogue versions. Imported files are limited to 256 kB. Unknown fields, selection keys, inconsistent visibility and invalid camera values are rejected. This is a compatibility check, not a signature. Only distribute authorized observations.

## Browser check

Start a production build on localhost and set ANATOMIA_URL to its root. With Playwright 1.65.1 installed separately on NODE_PATH, its Firefox browser installed and Chrome available, run

```sh
node scripts/research/replay-check.mjs chromium
node scripts/research/replay-check.mjs firefox
```

The check reopens an overview, rotated kidney pair and isolated kidney mesh. It compares all keys, requires pose error below 0.0001 per component, uses keyboard actions, checks a 396 × 756 emulated viewport for a reachable annotation and tests a wrong catalogue digest. Set ANATOMIA_SHOTS to a local directory for screenshots.
