# Independent replication request · Wilson–Cowan reference comparison

**External replication pending.** An independent implementation of a solver and a reproduction by another team are different checks. The first is available here. We welcome an independent rerun on another machine through [issue 18](https://github.com/jessicaNono/anatomia/issues/18). This is a draft procedure. No version, DOI or release is being issued.

## Online setup

Use a clean checkout of the exact PR head or release candidate you are testing. Record the full commit. For this comparison only Git, Node 22.23.1, CPython 3.13.6, NumPy 2.3.5 and SciPy 1.16.3 are needed. No GLB downloads, API keys, patients or private servers are required. From the repository root on macOS or Linux

```sh
git rev-parse HEAD
git status --short
node --version
python3.13 -m venv .venv
.venv/bin/python -m pip install -r scripts/research/requirements.txt
```

## Offline reproduction

```sh
mkdir -p results
.venv/bin/python scripts/research/replication.py > results/table.md
```

The runner checks [pinned input hashes](replication.sha256), writes an environment record and all four trajectory errors to results/replication.json and prints a Markdown table. Use a fresh results directory per run. A failed numerical comparison exits nonzero. Retain the output and redact local paths from errors before sharing.

| Protocol | First max absolute ΔE in ms, all four grids | Largest observed absolute trajectory difference, rounded |
| --- | ---: | ---: |
| pulse | 232 | 3.3195e-6 |
| train | 225 | 8.3918e-10 |
| balanced | 270 | 2.5782e-9 |

Expect 12 comparisons and two controls. The reported difference is the maximum across E and I for trial and control at common times. Use the [prescribed limits](REFERENCE.md), rather than exact floating-point equality across machines. The two control curves have zero difference between trial and control so the first peak is the initial sample. A sign reversal must be detected. No biological calibration is implied.

## Independent record

- Reviewer or team credit with consent, date and competing interests
- Revision, clean status, OS, CPU architecture and runtime versions
- Summary table, observed disagreements and failing controls, including null results
- Steps requiring clarification, deviations from the procedure and unresolved questions
- Separate sign-off by the responsible maintainer after reviewing the evidence

## Owner checklist before any release

- [ ] Resolve discrepancies or document their effect on the claims. Attach the independent record.
- [ ] Compare the version in package.json, package-lock.json and [CITATION.cff](../../CITATION.cff) against the proposed tag. The existing 0.1.0 does not identify this comparison. Cite the exact tested commit.
- [ ] Verify contributor credit, permission for redistributed files, [AGPL terms](../../LICENSE), the [asset register](../../public/assets/anatomy/LICENSE.md) and third-party dependency notices. Exclude local caches, secret configuration and participant data.
- [ ] Test the exact source URL in both views using NEXT_PUBLIC_ANATOMIA_SOURCE_URL and the reviewed SHA. Re-run checks from the distributable archive.
- [ ] If the owner elects to archive, check [Zenodo integration](https://help.zenodo.org/docs/vcs/archive-software/vcs-upload/), review metadata and archive contents, then seek separate authorization for a tagged release. Record a version DOI only after issuance and verify the link.
- [ ] Keep deployment separate under [governance](../../GOVERNANCE.md).
