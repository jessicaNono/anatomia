# Contributing to Anatomia

We welcome issues and pull requests in English and French. To reproduce an experiment, start with the [reference protocol](docs/research/BRAIN_SIMULATION.md#run-the-reference-experiment-from-the-command-line).

## Choose a contribution

- **Anatomy** — Identify the reference body, FMA, FJ or UBERON identifier, version, issue and a source reviewers can consult. Describe limitations in the source and any translation ambiguities.
- **Modeling** — Provide a hypothesis, JSON protocol, control and evaluation criterion. Distinguish numerical observations from biological interpretations.
- **Software** — Describe the steps, expected behavior and actual result. For rendering issues, include browser, operating system, viewport dimensions and an anonymized screenshot.

## Submit a change

1. Fork the repository and create a focused branch. Use the Node version in `.nvmrc` and run `npm ci`.
2. Keep local results in `results/`. Add a regression test when needed. For new assets, include the license, attribution, source, version, SHA-256 checksum, conversion procedure and alignment check. [Asset pipeline](docs/assets/PIPELINE.md).
3. Run `npm run verify` and open a pull request against `main`. Report the measurements you took and any remaining uncertainty. Disclose conflicts of interest relevant to the study.
4. Share only data you have the right to distribute. Exclude patient records, personal identifiers, private configuration files and confidential results. Report vulnerabilities through the [private reporting process](SECURITY.md).

You retain the rights to your contributions. By submitting them, you confirm that you may share them under the applicable license. Original code uses AGPL-3.0-only. Third-party resources use their documented licenses. Changes to the official repository follow the [project governance policy](GOVERNANCE.md).
