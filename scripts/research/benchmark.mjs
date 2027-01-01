import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { pilot, poolFor } from "./renal.mjs";
import { reconcile } from "./review.mjs";

export function predict(pool, q, contextual) {
  const matches = pool.filter(
    (r) =>
      r.concept === q.concept &&
      (!contextual || (q.side && q.region && r.side === q.side && r.region === q.region)),
  );
  const keys = [...new Set(matches.map((r) => r.key))].sort();
  return {
    keys,
    abstention: keys.length ? null : contextual ? "no-supported-context" : "no-direct-id",
    wrongSide: matches.some((r) => r.side && q.side && r.side !== q.side),
  };
}

const sum = (rows, fn) => rows.filter(fn).length;
const ratio = (hits, total) => ({ hits, total, fraction: total ? hits / total : null });
export function score(panel, comparisons) {
  const records = new Map();
  for (const { query, history } of comparisons) {
    if (records.has(query)) throw Error("Duplicate query");
    const slots = ["A", "B", "C"];
    if (!history || Object.keys(history).some((key) => !slots.includes(key)))
      throw Error("Unexpected reviewer slot");
    const logs = slots.flatMap((k) => {
      if (!Array.isArray(history[k]) || history[k].some((d) => d.slot !== k))
        throw Error("Unexpected reviewer slot");
      return history[k];
    });
    if (!logs.length) throw Error("Empty record");
    records.set(query, reconcile(panel, query, logs[0].scene, logs));
  }
  const rows = panel.queries.map((q) => {
    const pool = poolFor(panel, q),
      result = records.get(q.id);
    const answer = result?.outcome;
    const evaluate = (contextual) => {
      const prediction = predict(pool, q, contextual);
      const exact =
        answer?.status === "set" ? JSON.stringify(answer.keys) === JSON.stringify(prediction.keys) : null;
      return { ...prediction, exact };
    };
    return {
      query: q.id,
      concept: q.concept,
      status: answer?.status ?? "pending",
      agreement: result?.agreement ?? null,
      direct: evaluate(false),
      context: evaluate(true),
    };
  });
  const primary = rows.filter((r) => r.status === "set"),
    negatives = rows.filter((r) => r.status === "absent");
  const eligible = rows.filter((r) => ["set", "absent"].includes(r.status));
  const complete = rows.filter((r) => r.agreement !== null);
  function metrics(method) {
    return {
      exact: ratio(
        sum(primary, (r) => r[method].exact),
        primary.length,
      ),
      coverage: ratio(
        sum(eligible, (r) => r[method].keys.length),
        eligible.length,
      ),
      falseMatches: ratio(
        sum(negatives, (r) => r[method].keys.length),
        negatives.length,
      ),
      oppositeSide: ratio(
        sum(eligible, (r) => r[method].wrongSide),
        eligible.length,
      ),
    };
  }
  const paired = Object.entries(Object.groupBy(primary, (r) => r.concept)).map(([concept, group]) => ({
    concept,
    n: group.length,
    difference: (sum(group, (r) => r.context.exact) - sum(group, (r) => r.direct.exact)) / group.length,
  }));
  return {
    scope: "pilot only",
    agreement: ratio(
      sum(complete, (r) => r.agreement),
      complete.length,
    ),
    missingPairs: rows.length - complete.length,
    counts: Object.fromEntries(
      Object.entries(Object.groupBy(rows, (r) => r.status)).map(([k, v]) => [k, v.length]),
    ),
    direct: metrics("direct"),
    context: metrics("context"),
    paired,
    rows,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(
    JSON.stringify(
      score(
        pilot(),
        process.argv.slice(2).map((f) => JSON.parse(readFileSync(f))),
      ),
      null,
      2,
    ),
  );
}
