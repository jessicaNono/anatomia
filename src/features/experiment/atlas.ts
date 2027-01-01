import type { Sex } from "./protocol";

// Pinned node indices from HRA United v1.10. The integration test checks the
// ontology, side, complete group membership and real GLB for both specimens.
export function packs(body: Sex) {
  const root = "/assets/anatomy/visible-human/" + body;
  return [root + "-urinary-v1.10.glb", root + "-skin-v1.10.glb"];
}
export function renalNodes(body: Sex) {
  const male = body === "male";
  const node = (n: number) => "HRA_" + n;
  return {
    skin: node(6),
    left: node(male ? 613 : 636),
    right: node(male ? 663 : 641),
    pelvis: node(male ? 590 : 704),
    hilum: node(male ? 610 : 608),
    pyramid: Array.from({ length: male ? 9 : 11 }, (_, i) => node((male ? 626 : 623) + i)),
  };
}
