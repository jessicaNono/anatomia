# Contributing to Anatomia

We welcome issues and pull requests in English and French. To reproduce an experiment, start with the [reference protocol](docs/research/BRAIN_SIMULATION.md#run-the-reference-experiment-from-the-command-line).

## Choose a contribution

- **Anatomy** — Identify the reference body, FMA, FJ or UBERON identifier, version, issue and a source reviewers can consult. Describe limitations in the source and any translation ambiguities.
- **Modeling** — Provide a hypothesis, JSON protocol, control and evaluation criterion. Distinguish numerical observations from biological interpretations.
- **Software** — Describe the steps, expected behavior and actual result. For rendering issues, include browser, operating system, viewport dimensions and an anonymized screenshot.

## Contribute through a fork

Anyone can clone Anatomia. Pushing a branch directly to `jessicaNono/anatomia` requires write access. [Create a fork](https://github.com/jessicaNono/anatomia/fork) under your GitHub account, then follow the path that matches your setup. Replace `YOUR-USERNAME` with your GitHub username.

### Start from a fresh clone

Clone your fork and create a branch for your change. Here, `origin` points to your fork.

```sh
git clone https://github.com/YOUR-USERNAME/anatomia.git
cd anatomia
git switch -c improve-atlas-docs
```

Use the Node version in `.nvmrc` and run `npm ci`. After you commit your changes, run `npm run verify` and push your branch with `git push -u origin HEAD`.

### Push an existing local branch

If you cloned the official repository and GitHub denied your push, keep your current clone and commits. From your working directory, check the current branch and remotes.

```sh
git status
git remote -v
```

If you worked on `main`, run `git switch -c improve-atlas-docs` to create a branch at your current commit. Otherwise, stay on your existing branch.

Commit any remaining changes you want to share. Add your fork as a separate remote, run the checks and push once they pass. Skip the first command if `fork` already points to your repository.

```sh
git remote add fork https://github.com/YOUR-USERNAME/anatomia.git
npm run verify
git push -u fork HEAD
```

This leaves `origin` unchanged. The push sets your branch to track the copy on your fork.

### Open a pull request

Open the [comparison page](https://github.com/jessicaNono/anatomia/compare) and select **compare across forks**. Choose `jessicaNono/anatomia` and `main` as the base, then select your fork and the branch you pushed as the head. Review the diff and open a pull request.

- Report the measurements you took and any remaining uncertainty. Disclose conflicts of interest relevant to the study.
- Keep local results in `results/`. Add a regression test when needed. For new assets, include the license, attribution, source, version, SHA-256 checksum, conversion procedure and alignment check. [Asset pipeline](docs/assets/PIPELINE.md).
- Share only data you have the right to distribute. Exclude patient records, personal identifiers, private configuration files and confidential results. Report vulnerabilities through the [private reporting process](SECURITY.md).

You retain the rights to your contributions. By submitting them, you confirm that you may share them under the applicable license. Original code uses AGPL-3.0-only. Third-party resources use their documented licenses. Changes to the official repository follow the [project governance policy](GOVERNANCE.md).
