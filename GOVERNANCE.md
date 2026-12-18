# Anatomia governance

The official repository is [jessicaNono/anatomia](https://github.com/jessicaNono/anatomia). Its owner, [@jessicaNono](https://github.com/jessicaNono), makes decisions about the roadmap, merges, write access, official releases and deployments. Authors are responsible for their scientific publications.

## Proposals and decisions

1. Propose a study or model change by describing the question, comparator and a verifiable measure. Small fixes can go directly into a pull request.
2. Request review of both the code and the evidence. Changes to anatomical mappings must identify the affected versions, structures and sources. The maintainer may seek independent expertise or defer a decision.
3. Changes to `main` go through a pull request and CI checks. The owner decides on external contributions and may merge her own changes after checks pass. Record the reasons for acceptance or rejection in the discussion.
4. The owner publishes releases after checking licenses and results. Update the npm version, lockfile, citation and corresponding source link together. Release from the verified commit. Deploy the site separately.

## Standards of evidence

Software checks establish specific properties such as GLB integrity or the reproducibility of a time series. Claims of scientific validation require a dated review documenting the reviewer's qualifications, scope, version examined, reservations and any conflicts of interest. Clinical validation requires separate evidence. [Anatomical review checklist](docs/validation/ANATOMICAL_REVIEW_CHECKLIST.md).

## Rights and independence

Contributors retain their rights and grant the licenses applicable to their work. Any license change must respect existing rights. The AGPL permits forks and commercial use under its terms. Forks may adopt independent governance. Please identify each fork's origin and maintainer clearly so users can distinguish it from the official site. [Software license](LICENSE) · [Data and attribution](public/assets/anatomy/LICENSE.md).
