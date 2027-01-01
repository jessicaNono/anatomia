import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath } from "node:url";
import {
  experimentCsv,
  experimentJson,
  importProtocol,
  simulate,
  modelDoi,
  experimentSchema,
} from "../../src/features/brain-lab/simulation.ts";

const cwd = fileURLToPath(new URL("../../", import.meta.url));
export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
export async function provenance() {
  const git = (...args) =>
    execFileSync("git", args, { cwd, stdio: ["ignore", "pipe", "ignore"], encoding: "utf8" }).trim();
  let source = { revision: null, tree: null, dirty: null };
  try {
    if (!git("rev-parse", "--show-prefix")) {
      source = {
        revision: git("rev-parse", "HEAD"),
        tree: git("rev-parse", "HEAD^{tree}"),
        dirty: !!git("status", "--porcelain"),
      };
    }
  } catch {
    /* An archive may have no Git metadata. */
  }
  return {
    source,
    lockSha256: digest(await readFile(join(cwd, "package-lock.json"))),
    solverVersion: experimentSchema,
    replay: "npm run research -- --protocol protocol.json",
  };
}
export function peak(run) {
  const max = run.samples.reduce((a, b) => (Math.abs(a.e - a.controlE) >= Math.abs(b.e - b.controlE) ? a : b));
  return { timeMs: max.timeMs, value: Math.abs(max.e - max.controlE) };
}

export async function verifyRun(directory, numeric) {
  const load = (name) => readFile(join(directory, name), "utf8");
  const [meta, protocol, csv, check] = await Promise.all(
    ["summary.json", "protocol.json", "series.csv", "summary.sha256"].map(load),
  );
  if (check.trim() !== digest(meta)) throw Error("Summary digest mismatch");
  const summary = JSON.parse(meta);
  for (const [name, data] of [
    ["protocol.json", protocol],
    ["series.csv", csv],
  ]) {
    if (summary.sha256[name] !== digest(data)) throw Error("Checksum mismatch: " + name);
  }
  const current = await provenance();
  if (
    summary.schema !== "anatomia.run.v1" ||
    summary.protocolSchema !== experimentSchema ||
    summary.modelDoi !== modelDoi ||
    summary.provenance.solverVersion !== experimentSchema ||
    summary.provenance.lockSha256 !== current.lockSha256 ||
    summary.software.solverSha256 !== digest(await readFile(join(cwd, "src/features/brain-lab/simulation.ts")))
  ) {
    throw Error("Incompatible model, solver or dependency lock");
  }
  const run = simulate(importProtocol(protocol));
  const equal = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= (numeric ? 1e-10 : 0);
  const expected = peak(run);
  if (
    summary.sampleCount !== run.samples.length ||
    expected.timeMs !== summary.peakAbsoluteDeltaE.timeMs ||
    !equal(expected.value, summary.peakAbsoluteDeltaE.value) ||
    !equal(summary.maxStepDifference, run.diagnostics.maxStepDifference) ||
    !equal(JSON.parse(protocol).diagnostics.maxStepDifference, run.diagnostics.maxStepDifference)
  )
    throw Error("Inconsistent diagnostics");
  if (!numeric) {
    if (csv !== experimentCsv(run) || protocol !== experimentJson(run)) throw Error("Replay differs");
  } else {
    // Numeric tolerances apply only to computed values, never to the model description.
    const expectedFile = JSON.parse(experimentJson(run));
    const actualFile = JSON.parse(protocol);
    actualFile.diagnostics.maxStepDifference = expectedFile.diagnostics.maxStepDifference;
    if (!isDeepStrictEqual(actualFile, expectedFile)) throw Error("Inconsistent protocol metadata");
    const actual = csv.trimEnd().split("\n"),
      reference = experimentCsv(run).trimEnd().split("\n");
    if (actual.length !== reference.length || actual[0] !== reference[0]) throw Error("Invalid series layout");
    for (let i = 1; i < actual.length; i++) {
      const row = actual[i].split(","),
        ref = reference[i].split(",");
      if (
        row.length !== ref.length ||
        row.some((field, k) => !field.trim() || !equal(Number(field), Number(ref[k])))
      ) {
        throw Error("Numerical mismatch at sample " + i);
      }
    }
  }
  return { samples: run.samples.length, mode: numeric ? "numeric" : "exact", source: summary.provenance.source };
}
