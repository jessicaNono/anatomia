// Emit the system under test. Python computes reference values independently.
import { presetIds, presetProtocol, simulate, stepChoices } from "../../src/features/brain-lab/simulation.ts";
function emit(name, protocol) {
  const { samples } = simulate(protocol);
  console.log(
    JSON.stringify({ name, protocol, series: samples.map((s) => [s.timeMs, s.e, s.i, s.controlE, s.controlI]) }),
  );
}
for (const name of presetIds) {
  for (const stepMs of stepChoices) emit(name, { ...presetProtocol(name), stepMs });
}
const zero = presetProtocol();
zero.stimulus.amplitudeE = 0;
emit("zero", zero);
const decay = structuredClone(zero);
decay.excitatory.initial = 0.25;
decay.inhibitory.initial = 0.125;
decay.weights = { ee: 0, ei: 0, ie: 0, ii: 0 };
emit("decay", decay);
