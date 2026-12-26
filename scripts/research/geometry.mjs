import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Matrix4, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { distances, surface } from "./surface.mjs";

async function load(path, hash) {
  const bytes = readFileSync(path);
  if (createHash("sha256").update(bytes).digest("hex") !== hash) throw Error("Digest mismatch " + path);
  const { scene } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    "",
  );
  scene.updateMatrixWorld(true);
  return scene;
}
const index = JSON.parse(readFileSync("public/assets/anatomy/visible-human/male-v1.10.json"));
const ref = index.references["united-male"];
const source = await load(".cache/anatomy-sources/hra/united-male.glb", ref.originalSha256);
const mm = new Matrix4().makeRotationX(Math.PI / 2).scale(new Vector3(1000, 1000, 1000));
const seed = 731,
  samples = 512,
  results = [];
for (const name of ["VH_M_left_renal_artery", "VH_M_outer_cortex_of_kidney_L"]) {
  const part = index.meshes["united-male/" + name];
  const file = ref.files.find((f) => part.asset.endsWith("/" + f.file));
  const web = await load("public" + part.asset, file.sha256);
  const original = source.getObjectByName(name),
    target = web.getObjectByName(part.node);
  if (target.userData.sourceNode !== name || !original?.isMesh) throw Error("Wrong surface");
  const a = surface(original.geometry.clone().applyMatrix4(original.matrixWorld).applyMatrix4(mm));
  const b = surface(target.geometry.clone().applyMatrix4(target.matrixWorld));
  results.push({
    name,
    file,
    native: a.stats,
    web: b.stats,
    nativeToWeb: distances(a, b, seed, samples),
    webToNative: distances(b, a, seed + 1, samples),
  });
}
console.log(
  JSON.stringify(
    {
      version: ref.version,
      credits: ref.credits,
      url: ref.url,
      license: ref.license,
      sha256: ref.originalSha256,
      frame: "Z up, mm",
      seed,
      samples,
      results,
    },
    null,
    2,
  ),
);
