// @vitest-environment node

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { experimentJson, presetProtocol, simulate } from "./simulation";

function run(directory: string, ...args: string[]) {
  return execFileSync(process.execPath, [
    "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/run-experiment.mjs", "--out", directory, ...args,
  ], { encoding: "utf8", stdio: "pipe" }).trim();
}

it("replays the reference pulse and records consistent file hashes in independent output directories", () => {
  const directory = mkdtempSync(join(tmpdir(), "anatomia-run-"));
  try {
    const first = run(directory);
    const protocol = join(first, "protocol.json");
    expect(readFileSync(protocol, "utf8")).toBe(experimentJson(simulate(presetProtocol())));
    const second = run(directory, "--protocol", protocol);
    expect(second).not.toBe(first);
    const summary = JSON.parse(readFileSync(join(first, "summary.json"), "utf8"));
    expect(summary.sampleCount).toBe(2001);
    expect(summary.peakAbsoluteDeltaE.timeMs).toBe(232);
    expect(summary.peakAbsoluteDeltaE.value).toBeCloseTo(0.472594326446, 9);
    expect(summary.maxStepDifference).toBeLessThan(2e-7);
    for (const file of ["series.csv", "protocol.json"]) {
      const bytes = readFileSync(join(first, file));
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(summary.sha256[file]);
      expect(readFileSync(join(second, file), "utf8")).toBe(bytes.toString());
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

it("rejects ambiguous inputs and inconsistent model metadata before writing results", () => {
  const directory = mkdtempSync(join(tmpdir(), "anatomia-input-"));
  try {
    const file = join(directory, "protocol.json");
    const doc = JSON.parse(experimentJson(simulate(presetProtocol())));
    writeFileSync(file, JSON.stringify({ ...doc, solver: { ...doc.solver, timeUnit: "s" } }));
    expect(() => run(directory, "--protocol", file)).toThrow(/format/);
    expect(() => run(directory, "--preset", "invalid")).toThrow();
    expect(() => run(directory, "--protocol", file, "--preset", "train")).toThrow();
    expect(readdirSync(directory)).toEqual(["protocol.json"]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

it("verifies replay offline and detects altered files", () => {
  const root = mkdtempSync(join(tmpdir(), "anatomia-verify-"));
  try {
    const dir = run(root, "--preset", "train");
    expect(JSON.parse(run(root, "--verify", dir)).mode).toBe("exact");
    expect(JSON.parse(run(root, "--verify", dir, "--numeric")).mode).toBe("numeric");
    const path = join(dir, "series.csv");
    writeFileSync(path, readFileSync(path, "utf8").replace("0,", "1,"));
    expect(() => run(root, "--verify", dir)).toThrow(/Checksum mismatch/);
    writeFileSync(join(dir,"summary.json"), "{}");
    expect(() => run(root, "--verify", dir)).toThrow(/Summary digest/);
  } finally { rmSync(root, { recursive: true, force: true }); }
}, 20000);

it("keeps solver metadata mandatory during numeric replay even with consistent digests", () => {
  const root = mkdtempSync(join(tmpdir(), "anatomia-metadata-"));
  try {
    const dir = run(root);
    const protocol = JSON.parse(readFileSync(join(dir, "protocol.json"), "utf8"));
    delete protocol.solver;
    const updated = JSON.stringify(protocol);
    const summary = JSON.parse(readFileSync(join(dir, "summary.json"), "utf8"));
    summary.sha256["protocol.json"] = createHash("sha256").update(updated).digest("hex");
    const meta = JSON.stringify(summary);
    writeFileSync(join(dir, "protocol.json"), updated);
    writeFileSync(join(dir, "summary.json"), meta);
    writeFileSync(join(dir, "summary.sha256"), createHash("sha256").update(meta).digest("hex"));
    expect(() => run(root, "--verify", dir, "--numeric")).toThrow(/protocol metadata/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
