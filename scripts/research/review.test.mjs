// @vitest-environment node
import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { pilot, digest } from "./renal.mjs";
import { packet, reconcile, reviewScene } from "./review.mjs";

it("keeps revisions, missingness and arbitration separate", () => {
  const p = { ...pilot(), status: "fixture" },
    q = p.queries[0].id,
    scene = digest("fixture");
  const read = (...records) => reconcile(p, q, scene, records);
  const a = { ...packet(p, q, scene, "A"), status: "absent", keys: [], reason: "fixture" };
  expect(a.schema).toBe("anatomia.fixture.v1");
  expect(() => reconcile(pilot(), q, scene, [a])).toThrow();
  const b = { ...a, slot: "B", status: "set", keys: a.candidates.slice(0, 2) };
  expect(read(a).missing).toEqual(["B"]);
  expect(read(a, b).agreement).toBe(false);
  expect(read(a, b).outcome).toBeNull();
  const c = { ...b, slot: "C" };
  expect(() => read(c, a, b)).toThrow(/independent/);
  expect(() => read(a, b, c, a)).toThrow(/arbitration/);
  expect(() => read(a, { ...a, slot: "B" }, c)).toThrow(/agreed/);
  expect(read(a, b, c).outcome.slot).toBe("C");
  expect(read(a, { ...b, slot: "A" }, b).history.A).toHaveLength(2);
  expect(() => read({ ...b, keys: ["unknown"] })).toThrow();
  expect(() => read({ ...a, scene: "foreign" })).toThrow();
  expect(() => read({ ...a, schema: "fixture" })).toThrow();
});

it("requires a matching export showing the full source group for each task", () => {
  const panel = pilot();
  for (const q of panel.queries) {
    const catalogue = JSON.parse(readFileSync(panel.inputs[q.from].file));
    const [target, group] = Object.entries(catalogue.concepts).find(([, g]) =>
      q.source.every((k) => (g.initial ?? g.meshes).includes(k)),
    );
    const view = {
      schema: "anatomia.scene.v1",
      version: "HRA United v1.10",
      frame: "atlas-mm-Z-up",
      body: q.from,
      catalogue: digest(JSON.stringify(catalogue)),
      target,
      selected: null, isolated: false, outline: true, zoomed: false,
      pose: { direction: [0, -1, 0], zoom: 0.4 },
      visible: group.initial ?? group.meshes,
    };
    const check = (override) => reviewScene(panel, q.id, Buffer.from(JSON.stringify({ ...view, ...override })));
    expect(check({})).toBe(digest(JSON.stringify(view)));
    expect(() => check({ body: q.to })).toThrow(/catalogue/);
    expect(() => check({ catalogue: "stale" })).toThrow(/catalogue/);
    expect(() => check({ pose: null })).toThrow(/framing/);
    expect(() => check({ visible: [...view.visible, "foreign"] })).toThrow(/mesh/);
    expect(() => check({ selected: "foreign" })).toThrow(/mesh/);
    expect(() => check({ visible: [] })).toThrow(/mesh/);
    if (q.source.length > 1) expect(() => check({ isolated: true, selected: q.source[0] })).toThrow(/mesh/);
  }
});
