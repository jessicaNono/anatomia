// @vitest-environment node
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Mesh, Matrix4 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { expect, it } from "vitest";
import { packs, renalNodes } from "./atlas";

const digests = {
  male: [
    "3ea12ad1bf026671eb3ae0a8364a371ae380df5f840d2427e82a120ccca75a1b",
    "d9897025fdda52bf0b4f66cbeb6e5685b0f0f4992efa58d0e330358695b50e7d",
  ],
  female: [
    "8f48e172756bdfc12fe0bfb53b8cb4321cd185bb8ffe3d836bff83efcc7e256b",
    "d2ee2a0a188b175a9d955e5dbb86176785d894fff3eef21ca380a383757ee4fa",
  ],
};
for (const sex of ["male", "female"] as const) {
  it("matches the " + sex + " reference, side, ontology, native frame and all left pyramids", async () => {
    const root = "public/assets/anatomy/visible-human/";
    const { meshes } = JSON.parse(await readFile(root + sex + "-v1.10.json", "utf8"));
    const prefix = "united-" + sex + "/VH_" + (sex === "male" ? "M" : "F") + "_";
    const ids = renalNodes(sex);
    const keys = Object.keys(meshes)
      .filter((k) => k.startsWith(prefix + "renal_pyramid_L_"))
      .sort();
    expect(keys.length).toBe(sex === "male" ? 9 : 11);
    expect(keys.map((k) => meshes[k].node)).toEqual(ids.pyramid);
    const assets = packs(sex);
    const models = await Promise.all(
      assets.map(async (asset, i) => {
        const bytes = await readFile("public" + asset);
        expect(createHash("sha256").update(bytes).digest("hex")).toBe(digests[sex][i]);
        const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, "");
        scene.updateMatrixWorld(true);
        return scene;
      }),
    );
    for (const [name, node, code] of [
      ["skin", ids.skin, "0002097"],
      ["hilum_of_kidney_L", ids.hilum, "0008716"],
      ["renal_pelvis_L", ids.pelvis, "0001224"],
      ["outer_cortex_of_kidney_L", ids.left, "0002189"],
      ["outer_cortex_of_kidney_R", ids.right, "0002189"],
      ...keys.map((k, i) => [k.slice(prefix.length), ids.pyramid[i], "0004200"]),
    ]) {
      const entry = meshes[prefix + name];
      const pack = name === "skin" ? 1 : 0;
      expect(entry).toMatchObject({ node, ontologyId: "UBERON:" + code, asset: assets[pack] });
      const mesh = models[pack].getObjectByName(node);
      if (!(mesh instanceof Mesh)) throw Error(node);
      expect(mesh.matrixWorld.equals(new Matrix4())).toBe(true);
      const g = mesh.geometry;
      expect((g.index ?? g.attributes.position).count / 3).toBe(entry.triangles);
      g.computeBoundingBox();
      const b = g.boundingBox!;
      const bounds = [...b.min.toArray(), ...b.max.toArray()];
      bounds.forEach((v, i) => expect(v).toBeCloseTo(entry.boundsMm[i], 2));
    }
  });
}
