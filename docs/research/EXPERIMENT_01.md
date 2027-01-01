# Experiment 01 · Kidney spatial recall

**Technical rehearsal only.** Does studying landmarks in anatomical context improve recognition on a different specimen after seven days? The software implements a candidate task. No effect has been established. No participants have been enrolled or approved through this module.

## Try it locally

Run `npm run dev` with the repository's Node version. Open [Experiment 01](http://localhost:3000/experience-01?lang=en) or follow its link in the atlas welcome panel. English, French and German are available. WebGL 2 is required for all arms.

- **Quick try** allows manual advance, choice of method or random assignment, and an explicitly simulated return. One file contains all 19 trials. Use it for UI and scoring checks only.
- **Timed rehearsal** independently draws A, B or C with equal probability. Each of four learning trials lasts at least 15 seconds of visible time. The immediate test is self-paced. Save both the visit export and `retour.json`. The latter contains only a schema, a random session ID, the arm and the time of completion of the immediate test.
- **Resume on day 7** accepts that file after 168 hours on the device clock. A new export contains both return blocks. Match visits by the full random ID. No server, account, persistent browser storage or automatic response upload is used. Reloading discards unfinished work. The ticket is editable and reusable. The delay check provides no identity, integrity or attendance guarantees.

## Conditions and measurements

| Arm | Learning display |
| --- | --- |
| A | Two fixed orthographic projections of the same meshes, front and back |
| B | Freely rotatable and zoomable kidneys in isolation |
| C | A translucent body and the contralateral kidney, with optional isolation and restoration of the left kidney |

The welcome screen displays an unlabelled right kidney exterior. Learning always uses the male reference. The four targets are left kidney, left hilum, left outer cortex and the group of left renal pyramids. **All assessments use identical 3D controls across arms.** Each block randomizes target order and option order independently. Select a numbered candidate to see it highlighted, or pick a visible mesh. Confirm the final choice. The laterality task has two options. The other three have four, including the renal pelvis as a distractor. Guessing probabilities differ. The placement task comes last.

1. Immediate identification and placement on the original specimen.
2. Transfer to the female reference first on return.
3. Retention on the original reference last. The preceding transfer test could affect this measure.

The proposed primary endpoint is the fraction of correct transfer identifications, out of four. The planned comparison to consider first is C versus B. Scores for incomplete blocks are undefined. Other measures include mean identification time, immediate and retention scores and placement errors. No composite score or inference is calculated. Never pool quick trials with timed visits.

Placement starts from independently signed integer displacements of 15–45 mm on each native axis and 15–45 degrees around Y. Slider values are changes from that displaced pose. The position error is the Euclidean norm of the residual translation. Angular error is the absolute residual Y rotation about the centre of the left outer cortex bounding box. This is a one-axis task. The target is the native atlas transform, not a population norm.

## Provenance and files

[HuBMAP Human Reference Atlas, United v1.10](../../public/assets/anatomy/LICENSE.md), Kristen Browne and Heidi Schlehlein, CC BY 4.0. The viewer reuses Anatomia's simplified skin and urinary packs, with task-specific display colours and opacity. [Node mapping](../../src/features/experiment/atlas.ts) and [asset checks](../../src/features/experiment/atlas.test.ts) pin four file hashes, the catalogue labels, sides, transforms and bounds. Exterior views use outer cortex meshes as kidney proxies. Pyramid groups contain nine meshes on the male reference and eleven on the female reference. Neither count is a general anatomical claim. No source geometry is edited.

[Protocol and export schema](../../src/features/experiment/protocol.ts) use `anatomia.spatial.01.v1`. JSON retains the actual shuffled order, choices, initial and final poses, timings, actions and camera samples. Select actions use zero-based option indices. Adjust actions record the slider index and value. Camera samples store direction from the origin to the camera and relative zoom on rendered frames, at most ten samples per second. Events and samples each have a 2,048-entry limit per trial, with a truncation flag. CSV includes one row per trial with summary counts. Null fields are empty. Record the Git revision separately.

Time starts after a rendered frame and excludes hidden document time. Timers may overshoot under load. A failed scene can be retried after a loading error or timeout. Retry restarts the trial and records its retry count. Only the successful attempt contributes timings. JSON and CSV include answer keys even when the first timed visit hides the score. Treat files as potentially identifying, keep them private and outside version control.

## Verification

Run `npm run verify`. With Playwright available to Node and a local build running, run the commands below. Set `ANATOMIA_EXPERIMENT_URL` to override the local page URL and `ANATOMIA_SHOTS` to save screenshots.

```sh
node scripts/research/experience-check.mjs chromium
node scripts/research/experience-check.mjs firefox
node scripts/research/experience-check.mjs chromium --failure
node scripts/research/experience-check.mjs chromium --timed
node scripts/research/experience-check.mjs firefox --timed
```

The timing check runs real learning intervals, simulates a hidden tab, rejects an early ticket and advances the test browser's wall clock for the second visit. No seven-day observation or human performance data are implied.

## Before any human study

Require independent anatomical and language review, an appropriate ethics determination, consent and withdrawal procedures, secure storage and retention rules, and a preregistered analysis and sample size plan. Address repeated attempts, pre-exposure, answer leakage, camera scale, accessibility, prior knowledge, attrition and device effects. Test whether a four-item score can detect meaningful differences. The fixed specimen order confounds anatomy with specimen identity. These two examples cannot support conclusions about sex differences or clinical performance.
