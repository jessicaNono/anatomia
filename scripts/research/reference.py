"""Independent DOP853 comparison on a prescribed grid. No patient data."""
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.integrate import solve_ivp
from scipy.special import expit

# Preset-specific absolute error budgets. Halving h should give fourth-order convergence.
LIMITS = {1: 1e-5, 0.5: 1e-6, 0.25: 1e-7, 0.125: 1e-8}


def reference(p, times, reversed_sign=False):
    e, i, w, s = (p[k] for k in ("excitatory", "inhibitory", "weights", "stimulus"))
    weights = np.array([[w["ee"], w["ie"] if reversed_sign else -w["ie"]], [w["ei"], -w["ii"]]])
    gain, threshold, refractory, baseline, tau = (
        np.array([e[k], i[k]], dtype=float) for k in ("gain", "threshold", "refractory", "baseline", "tauMs"))
    rest = expit(-gain * threshold)
    initial = np.array([e["initial"], i["initial"]] * 2)
    starts = s["onsetMs"] + np.arange(s["count"]) * s["periodMs"]
    ends = starts + s["widthMs"]
    edges = np.unique([0, *starts, *ends, p["durationMs"]])
    output = np.full((len(times), 4), np.nan)
    output[0] = initial

    for start, end in zip(edges, edges[1:]):
        drive = np.tile(baseline, (2, 1))
        if np.any((starts <= start) & (start < ends)):
            drive[0] += [s["amplitudeE"], s["amplitudeI"]]

        def rhs(_, state, current=drive):
            xy = state.reshape(2, 2)
            signal = expit(gain * (xy @ weights.T + current - threshold)) - rest
            return (((1 - rest - refractory * xy) * signal - xy) / tau).ravel()

        mask = (times > start) & (times <= end)
        sol = solve_ivp(rhs, (start, end), initial, method="DOP853", t_eval=times[mask],
                        atol=1e-14, rtol=1e-12, max_step=2)
        if not sol.success:
            raise RuntimeError(sol.message)
        output[mask] = sol.y.T
        initial = sol.y[:, -1]
    return output


def compare(case):
    name, p = case["name"], case["protocol"]
    h = p["stepMs"]
    times = np.arange(round(p["durationMs"] / h) + 1) * h
    observed = np.asarray(case["series"])
    np.testing.assert_array_equal(observed[:, 0], times)
    trial = observed[:, 1:]
    expected = reference(p, times)
    if name == "zero":
        np.testing.assert_array_equal(expected, 0)
    if name == "decay":
        curve = np.column_stack((0.25 * np.exp(-times / 10), 0.125 * np.exp(-times / 20)))
        np.testing.assert_allclose(expected, np.tile(curve, (1, 2)), rtol=0, atol=1e-12)
    if name == "pulse" and h == 0.5:
        wrong = reference(p, times, reversed_sign=True)
        if not np.max(np.abs(wrong - trial)) > LIMITS[h]:
            raise AssertionError("Sign error escaped comparison")
    errors = np.max(np.abs(expected - trial), axis=0)
    peaks = [float(times[np.argmax(np.abs(x[:, 0] - x[:, 2]))]) for x in (expected, trial)]
    passed = bool(np.isfinite(errors).all() and max(errors) < LIMITS[h] and peaks[0] == peaks[1])
    return dict(name=name, stepMs=h, peakMs=peaks, maxErrors=errors.tolist(), passed=passed)


if __name__ == "__main__":
    data = subprocess.check_output(["node", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
                                    str(Path(__file__).with_name("reference-input.mjs"))], text=True)
    results = [compare(json.loads(line)) for line in data.splitlines()]
    print(json.dumps(results, indent=2, allow_nan=False))
    if len(results) != 14 or not all(row["passed"] for row in results):
        raise SystemExit("Numerical comparison failed")
