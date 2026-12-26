import { digest, peak, provenance, verifyRun } from "./research/verify-run.mjs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  experimentCsv, experimentJson, experimentSchema, importProtocol, modelDoi,
  presetIds, presetProtocol, simulate,
} from "../src/features/brain-lab/simulation.ts";

async function run() {
  const { values } = parseArgs({
    options: {
      protocol: { type: "string" },
      preset: { type: "string" },
      out: { type: "string", default: "results" },
      verify: { type: "string" },
      numeric: { type: "boolean" },
      help: { type: "boolean" },
    },
  });
  const usage = "npm run research -- [--preset " + presetIds.join("|") + " | --protocol file.json] [--out directory]";
  if (values.help) return console.log(usage + " or --verify directory [--numeric]");
  if (values.verify !== undefined) {
    if (values.protocol !== undefined || values.preset !== undefined) throw Error(usage);
    console.log(JSON.stringify(await verifyRun(values.verify, values.numeric)));
    return;
  }
  if (values.numeric) throw Error("Expected --verify directory");
  if (values.protocol !== undefined && values.preset !== undefined) throw new Error(usage);
  const preset = values.preset ?? "pulse";
  if (!presetIds.includes(preset)) throw new Error(usage);

  const protocol = values.protocol === undefined
    ? presetProtocol(preset)
    : importProtocol(await readFile(values.protocol, "utf8"));
  const run = simulate(protocol);
  const csv = experimentCsv(run);
  const json = experimentJson(run);
  const solver = await readFile(new URL("../src/features/brain-lab/simulation.ts", import.meta.url));
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const summary = {
    schema: "anatomia.run.v1",
    software: { name: pkg.name, version: pkg.version, node: process.version, solverSha256: digest(solver) },
    provenance: await provenance(),
    protocolSchema: experimentSchema,
    modelDoi,
    sampleCount: run.samples.length,
    peakAbsoluteDeltaE: peak(run),
    maxStepDifference: run.diagnostics.maxStepDifference,
    sha256: { "protocol.json": digest(json), "series.csv": digest(csv) },
  };

  await mkdir(values.out, { recursive: true });
  const directory = await mkdtemp(join(values.out, "wilson-cowan-"));
  try {
    await writeFile(join(directory, "protocol.json"), json);
    await writeFile(join(directory, "series.csv"), csv);
    const meta = JSON.stringify(summary, null, 2) + "\n";
    await writeFile(join(directory, "summary.json"), meta);
    await writeFile(join(directory, "summary.sha256"), digest(meta) + "\n");
  } catch (error) {
    await rm(directory, { recursive: true, force: true });
    throw error;
  }
  console.log(directory);
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
