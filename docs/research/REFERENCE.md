# Independent numerical comparison

Python 3.13 with `python -m pip install -r scripts/research/requirements.txt`. Run `python scripts/research/reference.py > comparison.json` with Node 22 on PATH. The JS process supplies parameters and observations. Python independently constructs millisecond grids, integrates the [equations](BRAIN_SIMULATION.md) with SciPy DOP853 and restarts at each stimulus boundary. Error order is trial E, trial I, control E, control I. Peak times are reference then observed.

Absolute error budgets for h = 1, 0.5, 0.25, 0.125 ms are 1e-5, 1e-6, 1e-7 and 1e-8, respectively, with exact agreement on first peak sample. These proposed regression limits are specific to these cases, informed by previous step-halving diagnostics. Controls cover zero drive, analytic decay and deliberate sign reversal. Agreement between algorithms is numerical evidence only. Independent research replication remains outstanding.

[SED-ML](https://sed-ml.org/) can describe a uniform time course, tasks, parameter changes and output variables. A portable implementation still needs a compatible model definition for the shifted response, precise pulse events and solver settings. These JSON exports do not claim SED-ML compatibility.

Local run on Node 22.23.1 and CPython 3.13.6, SciPy 1.16.3, NumPy 2.3.5. All 12 comparisons met the budgets. Worst absolute error across the four traces at 1 ms was 3.32e-6 (pulse), 8.40e-10 or less (train) and 2.58e-9 or less (balanced). Both methods reported 232, 225 and 270 ms respectively at all four steps. Zero and decay controls passed. Reversing the I to E sign exceeded the pulse limit as expected. The same developer ran both implementations on one host.
