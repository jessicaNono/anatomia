// @vitest-environment node
import { it, expect } from "vitest";
import { digest, pilot, poolFor } from "./renal.mjs";
import { packet, reconcile } from "./review.mjs";
import { score, predict } from "./benchmark.mjs";

it("scores exact sets, abstentions, side errors and unresolved cases with separate denominators", () => {
  const p = { ...pilot(), status: "fixture" },
    q = p.queries[0],
    scene = digest("fixture");
  const pool = poolFor(p, q),
    one = pool.find((r) => r.concept === q.concept && r.side === q.side);
  expect(predict([one, one], q, true).keys).toEqual([one.key]);
  expect(predict([{ ...one, side: "R" }], q, true).keys).toEqual([]);
  expect(predict([{ ...one, concept: null }], q, false).keys).toEqual([]);
  const make = (q, status, keys = []) =>
    reconcile(
      p,
      q.id,
      scene,
      ["A", "B"].map((slot) => ({
        ...packet(p, q.id, scene, slot),
        status,
        keys,
        reason: "test fixture",
      })),
    );
  const selected = pool.filter((x) => x.concept === q.concept && x.side === q.side).map((x) => x.key);
  const a = make(q, "set", selected),
    b = make(p.queries[1], "absent"),
    c = make(p.queries[2], "unresolved");
  const report = score(p, [a, b, c]);
  expect(() => score(pilot(), [a])).toThrow(/Invalid review/);
  expect(report.agreement).toEqual({ hits: 3, total: 3, fraction: 1 });
  expect(report.context.exact.fraction).toBe(1);
  expect(report.direct.exact.fraction).toBe(0);
  expect(report.direct.falseMatches.hits).toBe(1);
  expect(report.context.falseMatches.hits).toBe(0);
  expect(report.direct.oppositeSide.hits).toBe(2);
  expect(report.missingPairs).toBe(21);
  expect(report.paired[0].difference).toBe(1);
  const direct = predict(pool, q, false).keys;
  expect(score(p, [make(q, "set", direct)]).paired[0].difference).toBe(-1);
  expect(score(p, [make(q, "set", [one.key])]).paired[0].difference).toBe(0);
  expect(score(p, []).direct.exact.fraction).toBeNull();
  expect(() => score(p, [a, a])).toThrow();
  expect(() => score(p, [{ ...a, history: { ...a.history, D: a.history.A } }])).toThrow(/slot/);
  expect(() => score(p, [{ ...a, history: { ...a.history, B: a.history.A } }])).toThrow(/slot/);
});
