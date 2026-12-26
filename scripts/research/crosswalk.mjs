// United v1.10 uses one CSV record per line. Reject a format change explicitly.
export function parseCrosswalk(raw, source) {
  const [header, ...lines] = raw.toString("utf8").trimEnd().split(/\r?\n/);
  if (header.trim() !== "node_name,OntologyID,label") throw Error("Unexpected crosswalk header");
  const labels = new Map(),
    seen = new Map();
  const records = lines.map((line, index) => {
    const cells = Array.from(line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g), (m) =>
      (m[1]?.replaceAll('""', '"') ?? m[2]).trim(),
    );
    if (cells.length !== 3 || !/^(?:"(?:[^"]|"")*"|[^",]*)(?:,(?:"(?:[^"]|"")*"|[^",]*)){2}$/.test(line)) {
      throw Error("Malformed CSV at row " + (index + 2));
    }
    const [node, id, label] = cells;
    const valid = /^(?:UBERON|FMA):\d+$/.test(id);
    const issues = [];
    if (!node || !label || !id) issues.push("missing");
    if (id && !valid) issues.push("invalid-id");
    const key = JSON.stringify(cells);
    if (seen.has(key)) issues.push("duplicate");
    else seen.set(key, index + 2);
    const selected = !!(node && label && !labels.has(node));
    // Preserve the exact historic projection, including null for an unsupported ID.
    if (selected) labels.set(node, { name: label, ontologyId: valid ? id : null });
    return {
      row: index + 2,
      line,
      node,
      id,
      label,
      issues,
      reason: selected ? "first-labelled" : !node || !label ? "incomplete" : "alternative",
    };
  });
  const alternatives = new Map();
  for (const r of records) {
    if (!r.node || !r.label) continue;
    if (!alternatives.has(r.node)) alternatives.set(r.node, new Set());
    alternatives.get(r.node).add(JSON.stringify([r.id, r.label]));
  }
  for (const r of records) if (alternatives.get(r.node)?.size > 1) r.issues.push("conflict");
  return { labels, sidecar: { schema: "anatomia.crosswalk.v1", source, records } };
}

// Prototype projection of explicitly curated concept mappings, never inferred from mesh co-membership.
export function conceptTsv(mappings) {
  const columns = ["subject_id", "predicate_id", "object_id", "mapping_justification", "mapping_source", "comment"];
  const rows = mappings.map((row) => {
    if (
      ![row.subject_id, row.object_id].every((id) => /^(FMA|UBERON):\d+$/.test(id)) ||
      !/^skos:(exactMatch|broadMatch|narrowMatch|closeMatch|relatedMatch)$/.test(row.predicate_id) ||
      !/^semapv:\w+$/.test(row.mapping_justification) ||
      !row.mapping_source
    )
      throw Error("Incomplete concept mapping");
    return columns
      .map((k) => {
        const field = row[k] ?? "";
        if (typeof field !== "string" || /[\t\r\n]/.test(field)) throw Error("Unsafe TSV field");
        return field;
      })
      .join("\t");
  });
  return [columns.join("\t"), ...rows].join("\n") + "\n";
}
