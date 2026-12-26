// @vitest-environment node
import { it, expect } from "vitest";
import { pilot, poolFor, assertDisjoint } from "./renal.mjs";
it("holds out whole concepts and includes bilateral, sided and unmatched tasks", () => {
  const p = pilot();
  expect(p.queries).toHaveLength(24);
  expect(new Set(p.queries.map((q) => q.id)).size).toBe(24);
  for (const q of p.queries) {
    const available = poolFor(p, q).filter((r) => r.concept === q.concept && r.side === q.side);
    expect(available.length === 0).toBe(q.withheld);
  }
  expect(p.pools.male.find((r) => r.key.endsWith("_renal_pyramid_a")).side).toBe("R");
  expect(() => assertDisjoint(p.queries, [{ concept: "UBERON:0001228" }])).toThrow(/leakage/);
});
