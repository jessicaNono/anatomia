// @vitest-environment node
import { it, expect } from "vitest";
import { checkNetwork } from "./network.mjs";
const fixture = () => ({
  schema: "anatomia.network.v1",
  source: "unit test only",
  version: "0",
  sha256: "0".repeat(64),
  license: "CC0-1.0",
  direction: "row-to-column",
  weightUnit: "dimensionless",
  delayUnit: "ms",
  parcellation: { id: "fixture", version: "0", parcels: ["a", "b"] },
  nodes: [
    { id: "A", parcel: "a" },
    { id: "B", parcel: "b" },
  ],
  weights: {
    rows: ["A", "B"],
    columns: ["A", "B"],
    values: [
      [0, 1],
      [2, 0],
    ],
  },
  delays: {
    rows: ["A", "B"],
    columns: ["A", "B"],
    values: [
      [0, 3],
      [4, 0],
    ],
  },
});
it("accepts a consistent permutation and keeps the labelled edge", () => {
  const x = fixture();
  expect(checkNetwork(x).projection).toBe(false);
  x.nodes.reverse();
  for (const m of [x.weights, x.delays]) {
    m.rows.reverse();
    m.columns.reverse();
    m.values.reverse().forEach((row) => row.reverse());
  }
  expect(checkNetwork(x).nodes).toBe(2);
  expect(x.weights.values[x.weights.rows.indexOf("A")][x.weights.columns.indexOf("B")]).toBe(1);
});
it.each([
  (x) => (x.sha256 = [x.sha256]),
  (x) => x.parcellation.parcels.push("a "),
  (x) => (x.weights.values[0][1] = Infinity),
  (x) => x.parcellation.parcels.push("a"),
  (x) => x.weights.rows.reverse(),
  (x) => x.delays.values.pop(),
  (x) => (x.nodes[1].id = "A"),
  (x) => (x.nodes[0].parcel = "unknown"),
  (x) => (x.license = "unknown"),
  (x) => delete x.weightUnit,
  (x) => (x.delays.values[0][1] = -1),
])("blocks invalid input", (mutate) => {
  const x = fixture();
  mutate(x);
  expect(() => checkNetwork(x)).toThrow();
});
