# Local double review

The coordinator uses `node scripts/research/renal.mjs` to choose a query, checks the corresponding scene and keeps the frozen panel, scene and reader codes in protected storage. Example with an exported scene

```sh
node scripts/research/review.mjs prepare female/UBERON:0001228/L scene.json A reader-a.html
node scripts/research/review.mjs prepare female/UBERON:0001228/L scene.json B reader-b.html
node scripts/research/review.mjs compare female/UBERON:0001228/L scene.json A.json B.json > comparison.json
```

Send each reader only their own offline form, scene and instructions. Candidates are shuffled separately. Ask each to return the downloaded JSON privately. Rename copies as above. Keep the originals. Pass revisions in chronological order, retain earlier files and repeat arbitration if decisions change. For unresolved conflicts prepare C the same way, obtain a reasoned adjudication and append that record to the comparison command. A missing decision gives null agreement. Report agreement among complete A/B pairs before arbitration, plus the number missing.

These digests bind decisions to a task. They do not authenticate readers or verify that the coordinator supplied the correct scene. Local forms cannot prevent collaboration. Keep fixture and review directories separate and never promote test labels into scientific records. No central service or automatic clinical approval.
