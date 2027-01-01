# Local double review

The coordinator uses `node scripts/research/renal.mjs` to choose a query, checks the corresponding scene and keeps the frozen panel, scene and reader codes in protected storage. Example with an exported scene

```sh
node scripts/research/review.mjs prepare female/UBERON:0001228/L scene.json A reader-a.html
node scripts/research/review.mjs prepare female/UBERON:0001228/L scene.json B reader-b.html
node scripts/research/review.mjs compare female/UBERON:0001228/L scene.json A.json B.json > comparison.json
```

Export the specific source group from the atlas. For example, use the left renal papilla group for the example above. A general view of both kidneys hides those parts. Preparation and comparison require the matching body, version and catalogue digest, with every query source key included and visible. The coordinator tool checks the camera direction, zoom range, framing flags and exact list of visible keys. Reopen the scene in the viewer to verify framing and occlusion before distribution.

Send each reader only their own offline form, scene and instructions. Candidates are shuffled separately. Ask each to return the downloaded JSON privately. Rename copies as above. Keep the originals. Pass revisions in chronological order, retain earlier files and repeat arbitration if decisions change. When A and B agree, the comparison rejects an overriding C record. For unresolved conflicts prepare C the same way, obtain a reasoned adjudication and append that record to the comparison command. A missing decision gives null agreement. Report agreement among complete A/B pairs before arbitration, plus the number missing.

For automated tests use a panel with status `fixture`. This changes both the task digest and the decision schema. The command line always uses the unreviewed research panel and rejects these test records.

These digests bind decisions to a task. They do not authenticate readers or verify that the coordinator supplied the correct scene. Local forms cannot prevent collaboration. Keep fixture and review directories separate and never promote test labels into scientific records. No central service or automatic clinical approval.
