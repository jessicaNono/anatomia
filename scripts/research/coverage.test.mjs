// @vitest-environment node
import { expect, it } from "vitest";
import { audit, changedMappings } from "./coverage.mjs";

it("reproduces the direct intersections without joining unrelated identifiers", () => {
  const { inputs, counts, entries } = audit();
  expect(Object.values(inputs).map((x) => [x.total, x.missing])).toEqual([
    [948, 212],
    [918, 209],
    [2234, 0],
  ]);
  expect(counts).toEqual({ shared: 507, single: 417, repeated: 78, unequal: 12, three: 69, singleThree: 55 });
  const row = entries.find((x) => x.source === "bodyparts");
  expect(row.id).toBe(row.raw.replace("FMA", "FMA:"));
  expect(changedMappings([row], [{ ...row, raw: null }])).toEqual([
    { key: "bodyparts/" + row.key, before: row.raw, after: null },
  ]);
});
