# Prespecified sensitivity grid

Run `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/research/sensitivity.mjs` at the repository root. Start from pulse and cross excitatory amplitudes 0.35, 1, 2 with excitatory time constants of 5, 10, 20 ms and RK4 steps of 0.125, 0.25, 0.5, 1 ms. The 1 ms step violates the time constant rule for 5 ms, so retain all three rejections. Compare the first grid maximum of the absolute trial minus control excitatory activity.

Under `results/sensitivity`, grid.json retains parameters, differences in peak timing and amplitude, solver digest and outcomes. CSV files contain all completed traces. Open grid.html locally for a plot and table. Sampling effects compare a subset of the 0.125 ms trajectory with the full grid. Integration effects compare the coarser simulation with the same subset. The dense trace is a numerical comparator. No confidence interval for biological response can be inferred.
