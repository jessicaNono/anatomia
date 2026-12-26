// @vitest-environment node
import { expect, it } from "vitest";
import { pilot, digest } from "./renal.mjs";
import { packet, reconcile } from "./review.mjs";

it("keeps revisions, missingness and arbitration separate", () => {
  const p = pilot(),
    q = p.queries[0].id,
    scene = digest("fixture");
  const read = (...records) => reconcile(p, q, scene, records);
  const a = { ...packet(p, q, scene, "A"), status: "absent", keys: [], reason: "fixture" };
  const b = { ...a, slot: "B", status: "set", keys: a.candidates.slice(0, 2) };
  expect(read(a).missing).toEqual(["B"]);
  expect(read(a, b).agreement).toBe(false);
  expect(read(a, b).outcome).toBeNull();
  const c = { ...b, slot: "C" };
  expect(() => read(c, a, b)).toThrow(/independent/);
  expect(() => read(a, b, c, a)).toThrow(/arbitration/);
  expect(read(a, b, c).outcome.slot).toBe("C");
  expect(read(a, { ...b, slot: "A" }, b).history.A).toHaveLength(2);
  expect(() => read({ ...b, keys: ["unknown"] })).toThrow();
  expect(() => read({ ...a, scene: "foreign" })).toThrow();
  expect(() => read({ ...a, schema: "fixture" })).toThrow();
});
