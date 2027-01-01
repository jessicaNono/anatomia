import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

function requireField(ok, name) {
  if (!ok) throw Error("Invalid or missing " + name);
}
const text = (s) => typeof s === "string" && s.length > 0 && s === s.trim();
const unique = (a) => new Set(a).size === a.length;
export function checkNetwork(data) {
  requireField(data?.schema === "anatomia.network.v1", "schema");
  requireField(
    text(data.source) && text(data.version) && text(data.sha256) && /^[a-f0-9]{64}$/.test(data.sha256),
    "source version or SHA-256",
  );
  requireField(["CC0-1.0", "CC-BY-4.0"].includes(data.license), "license (manual review required for other terms)");
  requireField(
    data.direction === "row-to-column" && data.weightUnit === "dimensionless" && data.delayUnit === "ms",
    "direction or units",
  );
  const { nodes, parcellation } = data;
  requireField(
    text(parcellation?.id) && text(parcellation.version) && Array.isArray(parcellation.parcels),
    "parcellation",
  );
  requireField(Array.isArray(nodes) && nodes.length > 0 && nodes.length <= 1024, "node count");
  requireField(parcellation.parcels.every(text) && unique(parcellation.parcels), "parcellation labels");
  const ids = nodes.map((n) => n?.id),
    parcels = nodes.map((n) => n?.parcel);
  requireField(ids.every(text) && unique(ids), "node IDs");
  requireField(
    parcels.every((p) => text(p) && parcellation.parcels.includes(p)) && unique(parcels),
    "parcel assignment",
  );
  for (const name of ["weights", "delays"]) {
    const matrix = data[name];
    for (const axis of ["rows", "columns"]) {
      const labels = matrix?.[axis];
      requireField(
        Array.isArray(labels) && labels.length === ids.length && ids.every((id, i) => id === labels[i]),
        name + " " + axis + " order",
      );
    }
    const values = matrix.values;
    requireField(
      Array.isArray(values) &&
        values.length === ids.length &&
        values.every(
          (row) =>
            Array.isArray(row) &&
            row.length === ids.length &&
            row.every((x) => Number.isFinite(x) && (name !== "delays" || x >= 0)),
        ),
      name + " dimensions or values",
    );
  }
  return { nodes: ids.length, status: "metadata-compatible", projection: false };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(checkNetwork(JSON.parse(readFileSync(process.argv[2]))));
}
