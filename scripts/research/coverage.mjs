import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const sources = {
  female: "visible-human/female-v1.10",
  male: "visible-human/male-v1.10",
  bodyparts: "exploration/catalog-v1",
};

export function audit(read = readFileSync) {
  const inputs = {},
    entries = [],
    groups = new Map();
  for (const [source, path] of Object.entries(sources)) {
    const bytes = read("public/assets/anatomy/" + path + ".json");
    const stats = (inputs[source] = {
      path,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      total: 0,
      missing: 0,
    });
    for (const [key, { ontologyId: raw }] of Object.entries(JSON.parse(bytes).meshes)) {
      if (source === "bodyparts" && !/^FJ\d+M?$/.test(key)) continue;
      stats.total++;
      const id = raw?.replace(/^FMA(\d+)$/, "FMA:$1") || null;
      entries.push({ source, key, raw: raw ?? null, id });
      if (!id) {
        stats.missing++;
        continue;
      }
      if (!groups.has(id)) groups.set(id, { female: 0, male: 0, bodyparts: 0 });
      groups.get(id)[source]++;
    }
  }
  const both = [...groups.values()].filter((g) => g.female && g.male);
  const single = (g) => g.female === 1 && g.male === 1;
  const count = (fn) => both.filter(fn).length;
  const counts = {
    shared: both.length,
    single: count(single),
    repeated: count((g) => g.female === g.male && !single(g)),
    unequal: count((g) => g.female !== g.male),
    three: count((g) => g.bodyparts > 0),
    singleThree: count((g) => single(g) && g.bodyparts === 1),
  };
  return { inputs, counts, entries, groups: Object.fromEntries(groups) };
}

export function changedMappings(before, after) {
  const index = (rows) => new Map(rows.map((r) => [r.source + "/" + r.key, r.raw]));
  const a = index(before),
    b = index(after);
  return [...new Set([...a.keys(), ...b.keys()])]
    .filter((k) => a.get(k) !== b.get(k))
    .map((key) => ({ key, before: a.get(key), after: b.get(key) }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = audit();
  const out = "results/coverage";
  if (process.argv[2])
    console.log(changedMappings(JSON.parse(readFileSync(process.argv[2])).entries, result.entries));
  mkdirSync(out, { recursive: true });
  const lines = result.entries.map(({ source, key, raw, id }) => {
    const g = result.groups[id];
    return [source, key, raw, id, g?.female, g?.male, g?.bodyparts]
      .map((value) => '"' + String(value ?? "").replaceAll('"', '""') + '"')
      .join(",");
  });
  writeFileSync(join(out, "meshes.csv"), ["source,key,raw,id,female,male,bodyparts", ...lines].join("\n") + "\n");
  writeFileSync(join(out, "audit.json"), JSON.stringify(result, null, 2) + "\n");
  console.log(result.counts);
}
