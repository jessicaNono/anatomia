# Human Anatomy 3D · Technical and scientific report

November 30, 2026 · Local platform assessment and proposed GPT integration

## Platform capabilities at the time of review

Anatomia combines a **reference 3D atlas** and a **simulation laboratory**. The atlas lets users locate, isolate and inspect structures. The lab computes how two theoretical neural populations respond to stimulation. A GPT could translate a question into an anatomical search or a simulation protocol, then explain the results with references.

The recommended first use case is a **neuroanatomy and simulation assistant that cites its sources** for teaching and exploratory research. The platform already provides the anatomical identifiers, scenes, solver and exports needed for a verifiable pilot. Individual patient decision support would require a separate clinical project with an institutional partner, medical leads and validation criteria specific to the intended use.

## 1. Atlas and 3D engine

| View | Functionality at the time of review | Data coverage |
|---|---|---|
| Body atlas `/` | Rotate, zoom, select on the body or in the list, adjust transparency, isolate, detach, restore and follow a camera-aware annotation | Outer envelope, heart, brain, stomach, kidneys and bladder. The base GLB contains 88 meshes. The brain adds 59 in the same coordinate frame. |
| Organ inspection | Information panels, detailed views, part selection and return to the body. The heart also has a guided tour and quiz. | The detailed heart reuses 83 meshes. Stomach, kidney and bladder views share a 20-mesh file that includes neighboring structures. |
| Laboratory `/cerveau` | Rotate, isolate, select internal structures, display annotations, adjust stimulation and compare with a control | The brain atlas offers 19 FMA concepts and 59 selectable meshes. The solver produces its own data independently of the selected 3D part. |

An **FMA** identifier denotes an anatomical concept. An **FJ** identifier denotes a BodyParts3D geometry element. For example, the brain concept `FMA50801` groups 59 FJ elements. A single FJ element may belong to several groups in the source table. A mapping usable by a GPT must therefore link the concept to the relevant parts, asset version and label source. This distinction keeps the anatomical link stable when a 3D file changes. [FIPAT neuroanatomical terminology](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/part/FR/TAH5257%20P2%20FR.htm) · [Brain manifest](../../public/assets/anatomy/bodyparts3d-brain.manifest.json).

The geometry comes from **BodyParts3D 4.0 PART-OF**, an adult male reference atlas. The application assembles a subset of these data. Coverage of other systems and anatomical variants requires further study. Manifests preserve sources, identifier mappings and file checksums. The project documents conversion, materials and display colors. The provider publishes the data under **CC BY 4.0** with attribution. [BodyParts3D description](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html) · [Source license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [Notice about legacy file statements](https://dbarchive.biosciencedbc.jp/update_histories/180) · [Project attribution and derivatives](../../public/assets/anatomy/LICENSE.md).

### Technical architecture

| Layer | Role and implementation |
|---|---|
| Application | Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3 and Node 22. The atlas interface and some information panels are available in French, English and German. The heart tour and quiz are in French. |
| WebGL rendering | Three.js, React Three Fiber and Drei load the GLBs. Camera limits follow organ dimensions. Annotations project a mesh point into screen space. |
| Anatomical data | Local GLB and JSON files supply the scene. Scripts pin source archives and check conversions. |
| Scientific computing | `simulation.ts` accepts a protocol, validates parameters and computes time series in the browser. The same code can run under Node. |
| Data interface | Selection state stays in the application. CSV and JSON exports record local calculations. A GPT API and patient data storage service were proposals at this milestone. |

Body and brain assets on the body route total **28.94 MB of raw GLB files**. This figure is the sum of file sizes. Network time and rendering memory vary with cache, browser and hardware. The brain loads independently. If it fails, the envelope and other organs remain usable. Physical device measurements and rendering budgets remain to be established. [Atlas architecture and code](../../src/features/technical-demo/BodyScene.tsx) · [Proposed measurement protocol](../performance/M1_BUDGETS.md).

## 2. Simulation and strength of evidence

### What the brain lab computes

The **Wilson–Cowan model** describes interactions between an excitatory population (E) and an inhibitory population (I) through two coupled differential equations. Inputs P(t) and Q(t) represent the pulses and background inputs defined by the protocol. Activity and amplitudes are dimensionless. Time is in milliseconds. Preset weights, slopes and thresholds draw on the published model. The lab's time constants and stimuli define illustrative examples. [Wilson and Cowan, *Biophysical Journal*, 1972](https://pmc.ncbi.nlm.nih.gov/articles/PMC1484078/) · [Platform equations and parameters](BRAIN_SIMULATION.md).

For each trial, the **RK4** solver computes the evolution of both populations over the full time window. The control keeps the same initial conditions, weights and background inputs with pulse amplitudes set to zero. A second run at half the time step gives a maximum numerical difference at matching times. JSON records the versioned protocol and CSV preserves the complete time series. A small half-step difference informs the numerical assessment of this run. Agreement with biological measurements would require a separate validation protocol. [Solver code](../../src/features/brain-lab/simulation.ts) · [Numerical tests](../../src/features/brain-lab/simulation.test.ts).

The results below were recomputed for this report under Node 22 using the repository presets. Each trial contains 2,001 time points over 1,000 ms at 0.5 ms intervals. The control stays at zero in all three examples.

| Protocol | Peak E | Peak I | E at 1,000 ms | Interpretation |
|---|---:|---:|---:|---|
| Single pulse to E | 0.47259 | 0.24848 | 0.43975 | Activity remains elevated after the pulse through the end of the computed window |
| Three weaker pulses to E | 0.05392 | 0.01053 | ≈ 0 | Transient peaks followed by a return toward the initial state |
| Pulse to E and I | 0.03917 | 0.05064 | ≈ 0 | Peak I exceeds peak E with these parameters |

The presets change several parameters at once. To isolate amplitude, start with **Pulse to E** and run two trials with amplitudes of **0.35** and **0.40**. Keep the 160 ms onset, 110 ms width and all other parameters identical. In the calculations for this report, E returned close to zero at 1,000 ms with amplitude 0.35 and reached 0.43975 with amplitude 0.40. A 0.25 ms step produced the same final values at the displayed precision. This observation raises a research question about transitions between dynamical regimes in the model.

The traces are model outputs. Relating them to a particular region, EEG, disease or therapeutic response would require data and explicit hypotheses. [How to reproduce a calculation](BRAIN_SIMULATION.md#reproduce-a-calculation).

### What the heart view shows

Cardiac playback animates the scale of the whole heart. The visible flow is a graphical illustration of movement. A quantitative cardiac cycle study would require a deformation model, physical inputs and independent measurements to compare wall motion, volumes, pressures or flow, depending on the research question. [Heart animation](../../src/features/technical-demo/HeartScene.tsx) · [FDA framework for assessing simulation credibility](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/assessing-credibility-computational-modeling-and-simulation-medical-device-submissions).

## 3. Proposed GPT integration

### Integration in Anatomia

A small Next.js server route such as `POST /api/atlas-assistant` could call the OpenAI **Responses API**. It would send the question, language and selected identifier. The key would stay in a server-side environment variable. The model would have access to a limited set of functions with structured parameters. The server would validate and execute each call. The application would display results, sources and available actions. The existing solver would continue to run in the browser. [OpenAI API quickstart](https://developers.openai.com/api/docs/quickstart) · [Function calling and strict schemas](https://developers.openai.com/api/docs/guides/function-calling#strict-mode).

```mermaid
flowchart LR
  U["Question and selection in Anatomia"] --> S["Server route"]
  S <--> G["GPT via Responses API"]
  S <--> R["FMA catalog and reviewed sources"]
  S --> V["Answer with sources and proposed actions"]
  V --> A["Selection in the 3D atlas"]
  V --> P["Protocol for review"]
  P --> C["Wilson–Cowan solver in the browser"]
  C --> X["Chart and exports"]
```

| Proposed function | Expected response | Application check |
|---|---|---|
| `find_structures` | Allowed concepts and French, English and German names for a query | Search the versioned catalog and handle ambiguous names. |
| `get_structure` | Information panel, FMA ID, associated meshes, provenance and review status | Require an exact manifest match. The user can open the structure from the panel. |
| `search_reviewed_references` | Excerpts linked to a reference, version and section | Retrieve sources from the authorized corpus. Each citation must support the associated statement. |
| `prepare_protocol` | Proposed parameters based on a preset and request | `validateProtocol` checks types, ranges and timing. The user reviews assumptions and starts the solver. |

An initial user request might be “Show me the left hippocampus and help me compare two amplitudes.” The assistant would offer to open `FMA72714` and prepare two protocols differing only in amplitude. The interface would explain that the selection locates the hippocampus in the atlas while the simulation explores two generic populations. Reported numbers would come from solver outputs. These function names and the example workflow describe a proposed interface.

Strict mode helps generate arguments that match the schema. The application still needs to check identifiers, permissions and numerical ranges. The server would retrieve passages from reviewed sources before passing them to the GPT for citation. To reconstruct an experiment, retain the GPT model version, catalog and solver versions, protocol JSON and reference identifiers. Cost and latency per task can help assess pilot feasibility. The OpenAI Developers plugin provides access to API implementation guides. [Function calling documentation](https://developers.openai.com/api/docs/guides/function-calling).

### Custom GPT in ChatGPT

A **custom GPT** offers another way to test the same catalog. Its Actions can call an API described by an OpenAPI schema with configured authentication. This approach requires a service reachable from ChatGPT. Direct integration with Anatomia has access to viewer state, making it better suited to scene guidance and local simulation. A custom GPT suits a pilot for querying the catalog from ChatGPT. [Configuring GPT Actions](https://help.openai.com/en/articles/9442513-configuring-actions-in-gpts).

### Health data and clinical decisions

The pilot would limit inputs to public anatomy data, simulated protocols and generic training questions. The server would filter inputs, restrict available functions and record technical metrics free of identifiable medical content. Requests for individual diagnosis or treatment would be directed to a qualified professional. OpenAI policies require appropriate professional involvement for tailored advice that requires a license. [OpenAI usage policies](https://openai.com/policies/usage-policies/).

The `store: false` option requests execution without retaining the response as application state. Monitoring logs follow separate controls and are normally retained for up to 30 days, subject to the provider's documented exceptions. Retention options and eligible features depend on the project, configuration and applicable agreements. [API data controls](https://developers.openai.com/api/docs/guides/your-data#data-controls-for-the-openai-api).

For use with health data in the European Union, the institution would need to document the legal basis, conditions for processing sensitive data, access, retention and processors. Processing likely to pose a high risk requires an impact assessment. If the intended purpose shifts toward diagnostic or treatment support, the software's qualification and applicable classification rules require assessment, including MDR Rule 11. [GDPR, Articles 6, 9 and 35](https://eur-lex.europa.eu/eli/reg/2016/679/) · [MDCG guidance on medical device software](https://health.ec.europa.eu/system/files/2025-06/mdcg_2019_11_en.pdf).

## 4. Research directions

| Direction | First testable question | Evidence to collect |
|---|---|---|
| **GPT-assisted neuroanatomy** | Does an answer with sources linked to a scene improve localization and understanding compared with the atlas alone? | Comparative exercises in French, English and German. Measure identifier accuracy, task success and duration, laterality errors and citation quality. |
| **Neural dynamics laboratory** | Over which parameter ranges does the model response remain transient, persistent or oscillatory? | Sweep parameters and initial conditions, replicate with a second solver and estimate sensitivity and robust regimes. |
| **Multiregional brain network** | Do explicit connections between regions improve agreement between a model and reference signals? | A functional atlas, connectivity matrix and shared coordinate frame with meshes. Validate on signals held out from fitting and quantify registration uncertainty. |
| **Cardiovascular physiology** | Can a simplified model reproduce an observed pressure–flow relationship under reference conditions? | Physical quantities with units, parameters, boundary conditions and comparison against independent references. Assess tissue deformation separately. |
| **Supervised clinical literature retrieval** | Do excerpts from versioned guidelines help a professional locate a relevant passage faster in a simulated task? | An authorized corpus, standardized cases, professional citation checks, critical error measurement and observation of use before any clinical study. |

For multiregional research, **The Virtual Brain** provides a published example of structural connectivity linking regional population models. **BIDS** provides a convention for organizing and describing neuroimaging datasets. Adopting either would require data selection, a review of usage terms and a verified mapping between simulated regions and the anatomical scene. An epilepsy research study could then examine signal propagation using authorized measurements and a partner team. A published virtual epilepsy patient study illustrates the data and validation such a project requires. [The Virtual Brain, Sanz Leon et al.](https://www.frontiersin.org/journals/neuroinformatics/articles/10.3389/fninf.2013.00010/full) · [BIDS, Gorgolewski et al.](https://doi.org/10.1038/sdata.2016.44) · [Epilepsy modeling study](https://pubmed.ncbi.nlm.nih.gov/35604575/).

## 5. Evaluating the first integration

1. **Define the use case with an anatomist and an educator.** Choose two tasks, locating a structure and preparing a stimulus comparison. Have reviewers check a small corpus. Record the concept, geometry version, label in each language, source and review status.
2. **Compare conditions on the same tasks.** Evaluate the atlas alone, a GPT supplied with the same text descriptions and a GPT connected to the atlas tools. Reserve unseen questions for evaluation. Include synonyms, left–right ambiguities, missing references and requests outside the intended scope.
3. **Assess outcomes separately.** The anatomist judges locations and sources. The test harness compares exported CSV files with solver outputs for the expected protocols. Users assess comprehension, time and clarity. Record every critical error even when average performance is good.
4. **Base the next decision on evidence.** Define thresholds before testing, such as a target FMA accuracy and zero observed critical errors. Publish the trial count, failures and limitations of the test set. Before a clinical study, define the population, comparator, primary outcome, responsibilities and monitoring. DECIDE-AI addresses early clinical evaluation of decision support. TRIPOD+AI covers reporting studies of clinical prediction models. [DECIDE-AI](https://www.nature.com/articles/s41591-022-01772-9) · [TRIPOD+AI](https://www.bmj.com/content/385/bmj-2023-078378).

## 6. Validation status and open decisions

| Check | Findings |
|---|---|
| Checks rerun on November 30 | All 24 Vitest tests in 7 files passed, as did `npm run typecheck` and `npm run lint`. The brain GLB and manifest were reproduced exactly using `node scripts/build-bodyparts3d-brain.mjs --check`. |
| Local numerical verification | Tests covered the analytical case of decoupled populations, pulse boundaries, step comparison, control and protocol reimport. The repository solver produced the three results in the table. |
| Browser | Local checks confirmed rendering in Firefox and exercised Chrome interactions including clicking the brain, retrying after errors and using the drawer in an emulated mobile viewport. |
| Governance and external validation | The dossier recorded an M1 `NO-GO`. Outstanding items included signed anatomical review, confirmation of devices and budgets, test plan approval and evidence of a remote CI run. A GPT pilot would also require a reviewed corpus and a decision on intended use. |

This technical snapshot describes local branch `codex/m0-render-repair` at commit `f9c8aab` with local modifications. These components can support a verifiable teaching experiment. The scientific priorities are to validate the anatomical mappings used in the pilot and measure the GPT's added value on defined tasks. [Authorization dossier](../governance/M1_AUTHORIZATION_STATUS.md) · [Required expertise](../governance/EXTERNAL_EXPERTISE_DECISIONS.md) · [CI configuration](../../.github/workflows/ci.yml).
