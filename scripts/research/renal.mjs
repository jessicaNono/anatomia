import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const digest = (value) => createHash("sha256").update(value).digest("hex");
export function assertDisjoint(pilot, evaluation) {
  const used = new Set(pilot.map((q) => q.concept));
  for (const q of evaluation) if (used.has(q.concept)) throw Error("Concept leakage: " + q.concept);
}

const terms = ["0001228", "0004200", "0001227", "0001226", "0001222", "0001223"].map((id) => "UBERON:" + id);
function candidates(catalogue) {
  return Object.entries(catalogue.meshes)
    .filter(([, m]) => terms.includes(m.ontologyId))
    .map(([key, m]) => {
      const parents = Object.keys(catalogue.concepts).filter((id) => catalogue.concepts[id].meshes.includes(key));
      const contexts = parents.filter((id) => /_(left_kidney|right_kidney|renal_pelvis_ureter_[LR])$/.test(id));
      const parent = contexts.length === 1 ? contexts[0] : null;
      const side = !parent ? null : /(_left_kidney|_L)$/.test(parent) ? "L" : "R";
      const region = !parent ? null : parent.endsWith("_kidney") ? "kidney" : "pelvis-ureter";
      return { key, concept: m.ontologyId, parent, side, region };
    });
}
export function pilot(read = readFileSync) {
  const inputs = {},
    pools = {},
    queries = [];
  for (const body of ["female", "male"]) {
    const file = "public/assets/anatomy/visible-human/" + body + "-v1.10.json";
    const bytes = read(file);
    inputs[body] = { file, sha256: digest(bytes) };
    pools[body] = candidates(JSON.parse(bytes));
  }
  for (const [from, to] of [
    ["female", "male"],
    ["male", "female"],
  ]) {
    const strata = new Map();
    for (const row of pools[from]) {
      if (!row.side) throw Error("Unresolved source context " + row.key);
      const id = [from, row.concept, row.side].join("/");
      if (!strata.has(id))
        strata.set(id, { id, from, to, concept: row.concept, side: row.side, region: row.region, source: [] });
      strata.get(id).source.push(row.key);
    }
    // A missing stratum must not silently shrink the fixed v1 panel.
    const expected = terms.flatMap((term, i) =>
      (i < 4 ? ["L", "R"] : [i === 4 ? "R" : "L"]).map((side) => [from, term, side].join("/")),
    );
    if (strata.size !== expected.length || expected.some((id) => !strata.has(id)))
      throw Error("Incomplete or unexpected renal strata for " + from);
    for (const q of strata.values()) {
      queries.push({ ...q, withheld: false });
      if (q.concept === terms[0]) queries.push({ ...q, id: q.id + "/withheld", withheld: true });
    }
  }
  return { schema: "anatomia.renal-pilot.v1", status: "unreviewed", inputs, pools, queries };
}

// A negative control removes the compatible side from the available pool, never from the source files.
export function poolFor(panel, q) {
  return panel.pools[q.to].filter((r) => !(q.withheld && r.concept === q.concept && r.side === q.side));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(pilot(), null, 2));
}
