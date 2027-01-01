# Anatomia

[![CI](https://github.com/jessicaNono/anatomia/actions/workflows/ci.yml/badge.svg)](https://github.com/jessicaNono/anatomia/actions/workflows/ci.yml)
[![Code AGPLv3](https://img.shields.io/badge/code-AGPLv3-176277)](LICENSE)

**Anatomia is an open-source 3D anatomy atlas and computational laboratory for research and teaching.** Explore an organ in its reference body, trace a mesh to its source, or reproduce a Wilson–Cowan experiment with a matched control. The interface supports English, French and German.

[Explore the atlas](https://anatomia.filparty.com/) · [Open the lab](https://anatomia.filparty.com/cerveau?lang=en) · [Contribute](CONTRIBUTING.md) · [Cite Anatomia](CITATION.cff)

![Reference body and close-up of the thorax derived from BodyParts3D](public/share/anatomia-atlas-v1.jpg)

## Get started

**Planning to contribute?** [Fork Anatomia](https://github.com/jessicaNono/anatomia/fork), [push your branch to your fork](CONTRIBUTING.md#contribute-through-a-fork) and open a pull request against `main`. Direct pushes to the official repository require write access, even for new branches. [Already cloned the project? Use your existing branch.](CONTRIBUTING.md#push-an-existing-local-branch)

To run the official version locally, use Node.js 22 and npm. The [`.nvmrc` file](.nvmrc) pins the exact Node version for use with nvm.

```sh
git clone https://github.com/jessicaNono/anatomia.git
cd anatomia
nvm use
npm ci
```

The repository includes the GLB models. Calculations run locally. You can run experiments from the command line or use a WebGL 2 browser to explore the 3D scenes.

### Reproduce the reference experiment

```sh
npm run research
```

The command runs a 1,000 ms simulation and prints the path to a new directory under `results/`. It contains a JSON protocol you can reimport, CSV time series for the experiment and control, and a summary with SHA-256 checksums.

In the default protocol, the absolute difference between the stimulated excitatory population and its control first reaches its maximum at **232 ms** on the sampling grid. Use this value to check numerical reproducibility. [Equations, assumptions and comparison of three protocols](docs/research/BRAIN_SIMULATION.md).

### Run the viewer

```sh
npm run dev
```

Open the [atlas](http://localhost:3000/), the [brain lab](http://localhost:3000/cerveau?lang=en) or [Experiment 01](http://localhost:3000/experience-01?lang=en). The [kidney spatial recall protocol](docs/research/EXPERIMENT_01.md) is available for technical rehearsal only.

| Question | Where to start |
| --- | --- |
| How can I locate a structure and find its identifiers? | [Reference bodies and conversion](docs/assets/PIPELINE.md) · [Model catalogs](public/assets/anatomy/README.md) |
| Which bones are separate meshes? How are adult profiles generated? | [Skeleton and morphology](docs/anatomy/SKELETON_AND_MORPHOLOGY.md) |
| Where do the cell models come from? | [Microscopy and scale](docs/anatomy/CELL_ATLAS.md) |
| How can I check the response to a pulse? | [Model, control and numerical accuracy](docs/research/BRAIN_SIMULATION.md) · [Solver](src/features/brain-lab/simulation.ts) |

The reference bodies represent different specimens, and coverage varies by region. The cardiac and circulation animations are illustrative. The lab models two theoretical populations independently of the displayed geometry. Clinical validation remains outstanding. Milestone reports describe the project at the time each report was written.

## Contribute to research

We welcome contributions in English and French. Here are three questions you can investigate.

- **Anatomy** — Which landmarks do two independent reviewers map consistently? Record the atlas versions and count missing and ambiguous structures separately.
- **Numerical methods** — How does the integration step affect peak amplitude and timing? Compare runs with identical inputs at matching sample times.
- **Usability** — How does regional framing affect a user's ability to locate an organ? Define tasks, error criteria and an evaluation protocol before collecting data.

[Propose a study](https://github.com/jessicaNono/anatomia/issues/new?template=research.yml) · [Contribution guide](CONTRIBUTING.md) · [Governance](GOVERNANCE.md) · [Security](SECURITY.md)

## Verify and build

```sh
npm run verify
ANATOMIA_STATIC_EXPORT=1 npm run build
```

The first command runs TypeScript checks, Vitest, linting and a Next.js build. The second generates a static export in `out/`. The code is organized by domain in [src/features](src/features). Integrity checks use the bundled models. To regenerate them, obtain the source archives listed in the [asset pipeline](docs/assets/PIPELINE.md).

For LAN testing, set `ANATOMIA_DEV_HOST` in `.env.local` to the additional hostname. When distributing a modified version, set `NEXT_PUBLIC_ANATOMIA_SOURCE_URL` before building so both views link to the corresponding source. Variables starting with `NEXT_PUBLIC_` are public.

## License and citation

Anatomia's original code and documentation are licensed under the [GNU AGPL v3 only](LICENSE). © 2026 jessicaNono and the Anatomia contributors. The license permits commercial use. Under section 13, if you modify the software and users interact with that version remotely over a network, you must offer them free access to its corresponding source code.

Data, derivatives, previews and third-party components retain their own licenses. The [attribution register](public/assets/anatomy/LICENSE.md) details the terms, including the ShareAlike requirement for the cardiomyocyte. BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. [BodyParts3D terms](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html).

In publications, cite the [software version](CITATION.cff), commit and anatomical sources you used. For simulations, include the model and protocol. [Wilson and Cowan, 1972](https://doi.org/10.1016/S0006-3495%2872%2986068-5).
