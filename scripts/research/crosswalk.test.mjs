// @vitest-environment node
import { it, expect } from "vitest";
import { parseCrosswalk, conceptTsv } from "./crosswalk.mjs";

it("keeps all source rows without replacing the first viewer label", () => {
  const input = 'node_name,OntologyID,label\nx,FMA:1,"A, B"\nx,FMA:1,"A, B"\nx,FMA:2,C\ny,,\nz,bad,Z';
  const { labels, sidecar } = parseCrosswalk(Buffer.from(input), { version: "fixture" });
  expect(labels.get("x")).toEqual({ name: "A, B", ontologyId: "FMA:1" });
  expect(JSON.parse(JSON.stringify(sidecar)).records.map((r) => r.issues)).toEqual([
    ["conflict"],
    ["duplicate", "conflict"],
    ["conflict"],
    ["missing"],
    ["invalid-id"],
  ]);
  expect(sidecar.records.map((r) => r.line)).toEqual(input.split("\n").slice(1));
  expect(() => parseCrosswalk("x")).toThrow();
});
it("only projects explicit concept mappings", () => {
  const row = {
    subject_id: "FMA:1",
    predicate_id: "skos:relatedMatch",
    object_id: "UBERON:2",
    mapping_justification: "semapv:ManualMappingCuration",
    mapping_source: "fixture",
    comment: "uncertain",
  };
  expect(conceptTsv([row])).toContain("fixture\tuncertain");
  expect(() => conceptTsv([{ ...row, subject_id: "FJ1" }])).toThrow();
});
