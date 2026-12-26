import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  simulate,
  experimentCsv,
  presetProtocol,
  stepChoices,
  ProtocolError,
} from "../../src/features/brain-lab/simulation.ts";

const output = "results/sensitivity";
mkdirSync(output, { recursive: true });
const save = (name, data) => writeFileSync(output + "/" + name, data);
const delta = (s) => Math.abs(s.e - s.controlE);
const peak = (series) => series.reduce((a, b) => (delta(b) > delta(a) ? b : a));
const rows = [];
for (const [name, time] of Object.entries({ pulse: 232, train: 225, balanced: 270 })) {
  for (const stepMs of stepChoices) {
    if (peak(simulate({ ...presetProtocol(name), stepMs }).samples).timeMs !== time)
      throw Error("Regression: " + name);
  }
}
for (const amplitude of [0.35, 1, 2])
  for (const tau of [5, 10, 20]) {
    const protocol = presetProtocol();
    protocol.stimulus.amplitudeE = amplitude;
    protocol.excitatory.tauMs = tau;
    let dense;
    for (const stepMs of stepChoices) {
      const input = { ...protocol, stepMs };
      try {
        const run = simulate(input);
        dense ??= run.samples;
        const matched = dense.filter((_, i) => i % (stepMs / 0.125) === 0);
        const full = peak(dense),
          sampled = peak(matched),
          observed = peak(run.samples);
        const maxTraceError = Math.max(
          ...matched.map((s, i) => Math.abs(s.e - s.controlE - (run.samples[i].e - run.samples[i].controlE))),
        );
        const trace = "a" + amplitude + "-tau" + tau + "-h" + stepMs + ".csv";
        save(trace, experimentCsv(run));
        rows.push({
          input,
          trace,
          status: "ok",
          time: observed.timeMs,
          value: delta(observed),
          maxTraceError,
          sampleShift: sampled.timeMs - full.timeMs,
          sampleChange: delta(sampled) - delta(full),
          integrationShift: observed.timeMs - sampled.timeMs,
          integrationChange: delta(observed) - delta(sampled),
        });
      } catch (error) {
        if (!(error instanceof ProtocolError)) throw error;
        rows.push({ input, status: error.message });
      }
    }
  }
const solver = createHash("sha256").update(readFileSync("src/features/brain-lab/simulation.ts")).digest("hex");
save("grid.json", JSON.stringify({ node: process.version, solver, rows }, null, 2));
const table = rows
  .map(({ input: p, status, time, value, maxTraceError, sampleShift, integrationShift }) => {
    const cells = [
      p.stimulus.amplitudeE,
      p.excitatory.tauMs,
      p.stepMs,
      status,
      time,
      value?.toPrecision(6),
      sampleShift,
      integrationShift,
      maxTraceError?.toExponential(3),
    ];
    const bar =
      value == null ? "" : '<meter min="0" max="1" value="' + value + '" aria-label="Peak difference"></meter>';
    return "<tr>" + cells.map((v) => "<td>" + (v ?? "—") + "</td>").join("") + "<td>" + bar + "</td></tr>";
  })
  .join("\n");
save(
  "grid.html",
  [
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>Pulse sensitivity</title>',
    "<style>body{font:16px system-ui;margin:3vw;color:#14353a}td,th{padding:.5em;text-align:right}tr:nth-child(even){background:#edf5f5}meter{width:12em}</style>",
    "<h1>Pulse sensitivity</h1><p>First absolute excitatory difference from control. Times in ms, activity and drive dimensionless.</p>",
    "<p>Sampling shift uses the dense trace alone. Integration shift compares two runs at matching times. Error is maximum absolute ΔE discrepancy, not biological uncertainty.</p>",
    "<table><caption>Wilson–Cowan model · 36 configurations</caption><thead><tr>",
    ...[
      "Drive",
      "τE",
      "Step",
      "Status",
      "Peak time",
      "|ΔE|",
      "Sampling shift",
      "Integration shift",
      "Error",
      "Peak scale 0–1",
    ].map((s) => "<th>" + s + "</th>"),
    "</tr></thead><tbody>",
    table,
    "</tbody></table></html>",
  ].join("\n"),
);
console.log(rows.length, "cases,", rows.filter((r) => r.status === "ok").length, "completed");
const unexpected = rows.filter(
  ({ input, status }) => status !== (input.excitatory.tauMs === 5 && input.stepMs === 1 ? "step" : "ok"),
);
if (rows.length !== 36 || unexpected.length) {
  console.error("Unexpected sweep outcome", unexpected);
  process.exitCode = 1;
}
