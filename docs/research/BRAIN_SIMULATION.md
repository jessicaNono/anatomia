# Brain laboratory

The `/cerveau` route provides two independent tools. The atlas displays static brain geometry. The simulation explores the response of two theoretical populations to rectangular pulses. Selecting an FMA concept or FJ element leaves the simulation parameters and results unchanged. The model has undergone neither clinical validation nor calibration against human observations.

## Atlas

The GLB contains the 59 unique elements associated with `FMA50801` in BodyParts3D 4.0 PART-OF, totaling 322,262 triangles and 6,274,988 bytes. The interface exposes 19 PART-OF concepts and each FJ element individually. FJ names come from OBJ headers. Concept memberships can overlap. Conversion preserves native millimeter coordinates and triangle order, indexes exact position/normal pairs and normalizes normals to unit length. Lighting and materials support visual inspection. Independent anatomical review of the mesh and mappings remains outstanding.

In the body view, the viewer loads the same file separately and aligns it with the envelope using source coordinates. The 59 parts form a single selection, the brain (`FMA50801`). Open detailed exploration from the information panel. If the brain fails to load, the envelope and other organs remain usable. [FIPAT and FMA terminology mapping](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/part/FR/TAH5257%20P2%20FR.htm).

Check the archive, index, GLB and manifest from the repository root with Node 22.

```bash
node scripts/build-bodyparts3d-brain.mjs --check
```

The script reads the two pinned resources in `.cache/anatomy-sources/`. The manifest lists SHA-256 checksums, triangle count, bounds, FMA/FJ identifiers and source names. [Official BodyParts3D downloads](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) · [License and attribution](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [Manifest](../../public/assets/anatomy/bodyparts3d-brain.manifest.json).

## Equations and units

The solver implements Wilson and Cowan's continuous-time equations 11, 12 and 15 for two homogeneous populations. The default weights, slopes, thresholds and refractory coefficients follow the parameter set in Figure 4. The lab's time constants, initial conditions and pulses form an illustrative protocol. [Wilson and Cowan, *Biophysical Journal*, 1972, DOI 10.1016/S0006-3495(72)86068-5](https://pmc.ncbi.nlm.nih.gov/articles/PMC1484078/).

```text
τE dE/dt = −E + (kE − rE E) SE(wEE E − wIE I + P(t))
τI dI/dt = −I + (kI − rI I) SI(wEI E − wII I + Q(t))

LX(x) = 1 / (1 + exp(−aX (x − θX)))
SX(x) = LX(x) − LX(0)
kX    = 1 − LX(0)

P(t) = baselineE + amplitudeE × u(t)
Q(t) = baselineI + amplitudeI × u(t)
```

The first subscript of a weight identifies the source and the second the target. Contributions from I enter the sigmoid arguments with a negative sign. `E`, `I`, `P`, `Q` and the weights are dimensionless. Relative model activity can be signed. Time `t` and time constants `τ` are in milliseconds. There is no direct conversion from a model amplitude or trace to electric current, hertz, EEG or regional brain activity. The model excludes spatial propagation, subject measurements and behavioral responses.

## Simulation conditions

- `u(t)` equals 1 on each interval `[start, end)` and 0 elsewhere. The period runs from one pulse onset to the next. Integer millisecond boundaries align with the integration grid.
- The control uses the same initial conditions, constants, weights and background inputs with `u(t) = 0`. The cursor reports `ΔE = E − E_control` and `ΔI = I − I_control`.
- Fixed-step fourth-order Runge–Kutta integration holds the input constant over each grid interval. Choose a step of 0.125, 0.25, 0.5 or 1 ms, at most one tenth of the smaller time constant. The lab accepts durations of 100–4,000 ms and up to 10 nonoverlapping pulses.
- The displayed maximum difference compares states at matching times for `Δt` and `Δt/2`, covering E and I for both trial and control. It measures numerical sensitivity for this protocol. Scientific accuracy and stability for other parameters require separate evidence.
- When screen space is limited, the chart preserves the extrema of each sample group. Cursor readouts and CSV exports use every grid sample, including the final time. Columns `input_e_model` and `input_i_model` give the trial inputs at each row's time. The control inputs are the protocol's two background values.

## Reproduce a calculation

1. Set the stimulus and population parameters, then select **Compute response**.
2. Download **JSON protocol** and **CSV time series**. The JSON uses the `anatomia.wilson-cowan.v1` schema to version the equations and solver and contains the parameters, units and diagnostic. Both exports reflect the last run. JavaScript engines may differ slightly in rounding.
3. Import the JSON in the interface or pass the exported file path to the command below.

## Run the reference experiment from the command line

The experiment compares the response of a pair of populations with a matched control. After `npm ci`, run these commands from the repository root with the Node version in `.nvmrc`.

```bash
npm run research
npm run research -- --preset train
npm run research -- --preset balanced
```

The command uses the same solver as the interface. Each run creates a separate subdirectory in `results/`.

- `protocol.json` contains the parameters used and the recalculated diagnostic.
- `series.csv` records both activities, their controls and the trial inputs at every time point.
- `summary.json` records versions, SHA-256 hashes of the solver and output files, and the time and value of the first maximum of `|E − E_control|` on the grid.

Run the following commands to repeat the default protocol and compare the time series on the same installation. You can also pass a JSON file exported from the lab to `--protocol`.

```sh
first=$(npm run --silent research)
second=$(npm run --silent research -- --protocol "$first/protocol.json")
cmp "$first/series.csv" "$second/series.csv"
```

| Protocol | Time of first maximum absolute E difference | Rounded value | Maximum step difference |
|---|---:|---:|---:|
| `pulse` | 232 ms | 0.4725943264 | 1.95 × 10⁻⁷ |
| `train` | 225 ms | 0.0539222715 | 4.86 × 10⁻¹¹ |
| `balanced` | 270 ms | 0.0391675160 | 1.48 × 10⁻¹⁰ |

These reference values come from version 0.1.0 on Node 22.23.1 with 2,001 samples spaced 0.5 ms apart. They help detect software regressions. Allow for rounding when comparing machines. The first protocol's test requires an absolute amplitude difference below 5 × 10⁻¹⁰, checks peak time and limits the step difference to 2 × 10⁻⁷. These thresholds apply to this example only. When citing an experiment, keep all three files, the Git revision and any local changes to the solver.

Calculations and exports run locally. Parameter limits provide numerical safeguards. Tests compare the solver with the analytical response of two decoupled populations and check control consistency, pulse boundaries, step refinement and protocol reimport. The relevant scientific reviewers still need to assess the geometry's accuracy, suitability for a particular experiment and biomedical interpretation.
