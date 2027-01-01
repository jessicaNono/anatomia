import { parseCrosswalk } from "./research/crosswalk.mjs";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Box3, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { simplifyAnatomyGeometry } from "./simplify-anatomy-geometry.mjs";

const version = "v1.10";
const license = "https://creativecommons.org/licenses/by/4.0/";
const cache = ".cache/anatomy-sources/hra";
const output = "public/assets/anatomy/visible-human";
const check = process.argv.includes("--check");
const download = process.argv.includes("--download");
const sourceHashes = {
  female: { glb: "95f0c3d2f918582608692ca1139e8bdb18c147a16470e9ee9af8b276bd77c422", tables: "2a367d3ad8c1cf1b083c884aed7d99fb3b504d482e1e49570ecdb4f03c84d55f" },
  male: { glb: "fae3ac193835e9e24cd13a0d0f11e6788183b290b0691b9b83ec81d907d94581", tables: "9ac1f2e278c9ae1febe0d1f79010de9721a5653a16a374c605fc8389419c58c1" },
};
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const mmZUp = new Matrix4().makeRotationX(Math.PI / 2).scale(new Vector3(1000, 1000, 1000));

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((result) => {
      this.result = result;
      this.onloadend?.({ target: this });
    });
  }
};

async function load(id, suffix, url) {
  const path = join(cache, `${id}.${suffix}`);
  try {
    return await readFile(path);
  } catch (failure) {
    if (!download || failure.code !== "ENOENT") throw failure;
    const response = await fetch(url, { signal: AbortSignal.timeout(300000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    await writeFile(path, bytes);
    return bytes;
  }
}

async function save(name, bytes) {
  const path = join(output, name);
  if (check) {
    if (!bytes.equals(await readFile(path))) throw new Error(`Build differs: ${path}`);
  } else {
    await writeFile(path, bytes);
  }
}



const colors = {
  nervous: "#ae91a8", respiratory: "#cc8c92", heart: "#a84053", vessel: "#a64454", digestive: "#c98e62",
  liver: "#8f534a", urinary: "#a85e68", reproductive: "#aa6c9b", bone: "#c6b49b", muscular: "#bd7068",
  lymphatic: "#9c7d9d", integument: "#c4b8aa", skin: "#abadaf",
};
const layerColors = { nervous: "nervous", muscular: "muscular", reproductive: "reproductive", digestive: "digestive",
  urinary: "urinary", circulatory: "heart", respiratory: "respiratory", lymphatic: "lymphatic", skeletal: "bone", lower_limb: "bone", integumentary: "integument" };

function surfaceColor(name, ancestry, layer, skin) {
  if (name === skin) return colors.skin;
  if (ancestry.some((value) => /blood_vasculature/i.test(value))) return /vein|vena_cava/i.test(name) ? "#4f81a6" : colors.vessel;
  if (ancestry.some((value) => /_liver$/i.test(value))) return colors.liver;
  return colors[layerColors[layer]];
}

async function assemble(sex, initial) {
  const reference = `united-${sex}`;
  const tag = `VH_${initial}`;
  const withTag = (name) => `${tag}_${name}`;
  const partId = (name) => `${reference}/${name}`;
  const data = `https://cdn.humanatlas.io/digital-objects/ref-organ/${reference}/${version}`;
  const url = `${data}/assets/3d-vh-${initial.toLowerCase()}-united.glb`;
  const crosswalkUrl = `${data}/assets/crosswalk.csv`;
  const [raw, crosswalk, metadata] = await Promise.all([
    load(reference, "glb", url), load(reference, "crosswalk.csv", crosswalkUrl), load(reference, "metadata.json", `${data}/metadata.json`),
  ]);
  const meta = JSON.parse(metadata);
  const source = meta.was_derived_from;
  const credits = source.creators.map(({ fullName, label }) => fullName || label);
  const distributions = source.distributions.map(({ downloadUrl }) => downloadUrl);
  if (meta.license !== license || meta.publisher !== "HuBMAP" || meta.version !== version || !credits.length ||
      ![url, crosswalkUrl].every((link) => distributions.includes(link)) || sha256(raw) !== sourceHashes[sex].glb ||
      sha256(crosswalk) !== sourceHashes[sex].tables) throw new Error(`Unverified ${reference} input`);

  const { labels, sidecar } = parseCrosswalk(crosswalk, {
    reference, version, crosswalkUrl, sha256: sourceHashes[sex].tables, license, credits,
  });
  const { scene, parser } = await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), "");
  scene.updateMatrixWorld(true);
  const nodeName = (node) => parser.json.nodes[parser.associations.get(node)?.nodes]?.name ?? node.name;
  const root = scene.children.find((node) => nodeName(node) === tag);
  if (!root || scene.children.length !== 1) throw new Error(`Ambiguous ${reference} root`);
  const nodeByName = new Map();
  root.traverse((node) => nodeByName.set(nodeName(node), node));
  const skinName = withTag("skin");
  const skinId = partId(skinName);
  const core = new Map();
  function coreFrom(group, accept = () => true) {
    const node = nodeByName.get(group);
    if (!node) throw new Error(`Missing overview group ${group}`);
    node.traverse((part) => {
      const name = nodeName(part);
      if (part instanceof Mesh && accept(name)) core.set(name, partId(group));
    });
  }

  coreFrom("Allen_brain");
  for (const [concept, pattern] of [
    ["lungs", /bronchopulmonary_segment/i], ["heart", /cardiac_atrium|ventricle|interventricular_septum/i],
    ["liver", /liver_capsule|capsule_of_the_liver/i], ["kidney", /kidney_capsule/i],
    ["pancreas", /pancreas|ucinate/i], ["small_intestine", /duodenum|jej[ue]num|ileum/i],
    ["colon", /colon|caecum|rectum/i], ["urinary_bladder", /fundus|smooth_muscle/i], ["spleen", /surface_of_spleen/i],
    ["vertebral_column", /vertebra|sacrum/i], ["pelvis", /ilium|pubis|ischium|sacrum|coccyx/i],
  ]) coreFrom(withTag(concept), (name) => pattern.test(name));
  for (const side of ["L", "R"]) coreFrom(withTag(`knee_${side}`), (name) => new RegExp(`_(femur|tibia|fibula|patella)_${side}$`).test(name));
  coreFrom(withTag("blood_vasculature"), (name) => /_aorta|vena_cava/.test(name));
  if (sex === "female") {
    for (const organ of ["uterus", "ovary", "fallopian_tube"]) coreFrom(withTag(organ));
    // The gland outer surfaces are incorporated when present. Its other models remain in the catalogue.
    coreFrom(withTag("mammary_gland"), (name) => /mammary_lobe|glandular_acini/i.test(name));
  } else {
    for (const organ of ["prostate_gland", "male_genital_duct"]) coreFrom(withTag(organ));
  }

  const excluded = new Set([withTag("placenta")]);
  const meshes = {};
  const concepts = {};
  const packs = new Map();
  const materials = new Map();
  const excludedNodes = [];
  const sortBy = (list) => [...new Set(list)].sort();

  function pack(id) {
    if (!packs.has(id)) {
      const group = new Group();
      group.name = `${reference}_${id}`;
      group.userData = { source: meta.see_also, credits, license, reference: sex };
      packs.set(id, group);
    }
    return packs.get(id);
  }

  function visit(node, layer, ancestry) {
    const name = nodeName(node);
    if (excluded.has(name)) {
      node.traverse((child) => { if (child instanceof Mesh) excludedNodes.push(nodeName(child)); });
      return null;
    }
    const id = partId(name);
    const label = labels.get(name) ?? { name, ontologyId: null };
    const path = [...ancestry, name];
    const children = node.children.map((child) => visit(child, layer, path)).filter(Boolean);
    const included = children.flatMap((id) => concepts[id]?.meshes ?? [id]);
    if (node instanceof Mesh) {
      const original = node.geometry.clone();
      original.applyMatrix4(node.matrixWorld).applyMatrix4(mmZUp);
      original.computeBoundingBox();
      const size = original.boundingBox.getSize(new Vector3()).length();
      const onBody = core.has(name);
      const target = name === skinName ? 30000 : onBody ? 1100 : 930;
      const error = name === skinName ? 1.15 : Math.max(0.06, Math.min(0.8, size * 0.006));
      const count = (original.index?.count ?? original.getAttribute("position").count) / 3;
      const { mesh, triangles } = simplifyAnatomyGeometry(original, Math.min(target, count), error);
      mesh.computeBoundingBox();
      const box = mesh.boundingBox;
      if (!triangles || box.isEmpty() || meshes[id]) throw new Error(`Invalid Visible Human mesh: ${id}`);
      const color = surfaceColor(name, path, layer, skinName);
      if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: 0.76 }));
      const out = new Mesh(mesh, materials.get(color));
      out.name = `HRA_${parser.associations.get(node).nodes}`;
      out.userData = { sourceNode: name, id, frame: sex };
      const destination = name === skinName ? "skin" : onBody ? "overview" : layer;
      pack(destination).add(out);
      meshes[id] = { ...label, reference, asset: `/assets/anatomy/visible-human/${sex}-${destination}-${version}.glb`, node: out.name,
        boundsMm: [...box.min.toArray(), ...box.max.toArray()].map((value) => Number(value.toFixed(3))), triangles,
        ...(onBody && { landmark: core.get(name) }) };
      included.push(id);
      original.dispose();
    }
    if (!included.length) return null;
    if (children.length) {
      const shown = included.filter((id) => core.has(id.slice(reference.length + 1)));
      concepts[id] = { ...label, reference, meshes: sortBy(included), children: children.filter((child) => concepts[child]),
        ...(shown.length && { initial: sortBy(shown) }) };
    }
    return id;
  }

  const systems = root.children.map((node) => {
    const layer = nodeName(node).slice(tag.length + 1).replace(/^(male_|female_)/, "").replace(/_system$/, "");
    if (!layerColors[layer]) throw new Error(`Unknown system ${nodeName(node)}`);
    return visit(node, layer, []);
  }).filter(Boolean);
  const overview = `${reference}/overview`;
  const overviewParts = sortBy([...core.keys()].map(partId));
  concepts[overview] = { name: "Whole body", ontologyId: null, meshes: overviewParts, children: systems, reference };

  if (!meshes[skinId] || overviewParts.some((id) => !meshes[id])) throw new Error(`Incomplete ${reference} overview`);
  const xyz = meshes[skinId].boundsMm;
  const skinBox = new Box3(new Vector3(...xyz.slice(0, 3)), new Vector3(...xyz.slice(3)));
  if (skinBox.getSize(new Vector3()).z < 1500) throw new Error(`Unexpected ${reference} skin dimensions`);
  for (const id of overviewParts) {
    const data = meshes[id].boundsMm;
    const box = new Box3(new Vector3(...data.slice(0, 3)), new Vector3(...data.slice(3)));
    if (!skinBox.containsPoint(box.getCenter(new Vector3()))) throw new Error(`Overview center outside ${reference}: ${id}`);
  }

  const files = [];
  for (const [name, group] of packs) {
    const file = `${sex}-${name}-${version}.glb`;
    const bytes = Buffer.from(await new GLTFExporter().parseAsync(group, { binary: true }));
    files.push({ file, sha256: sha256(bytes), bytes: bytes.length, count: group.children.length });
    await save(file, bytes);
    console.log(`${file}: ${group.children.length} surfaces, ${bytes.length} bytes`, { source: reference });
  }
  const references = { [reference]: { version, page: meta.see_also, title: source.title, credits, license,
    url, originalSha256: sourceHashes[sex].glb, crosswalkUrl, crosswalkSha256: sourceHashes[sex].tables,
    metadata: `${data}/metadata.json`, files, excludedNodes,
    changes: "Baked source transforms, metres to millimetres and Y-up to Z-up, vertex welding, simplification with locked borders, derived normals and display palette" } };
  const frame = { sex, overview, skin: skinId, reference, systems };
  await save(`${sex}-${version}.json`, Buffer.from(JSON.stringify({ frame, meshes, concepts, references }) + "\n"));
  if (process.argv.includes("--evidence")) {
    await mkdir("results/crosswalk", { recursive: true });
    await writeFile(join("results/crosswalk", reference + ".json"),
      JSON.stringify({ ...sidecar, excludedNodes }, null, 2) + "\n");
  }
  console.log(`${reference} catalogue: ${Object.keys(meshes).length} surfaces, ${overviewParts.length} in the overview, ${excludedNodes.length} unshown placental surfaces`);
}

await mkdir(output, { recursive: true });
await mkdir(cache, { recursive: true });
if (!process.argv.includes("--male")) await assemble("female", "F");
if (!process.argv.includes("--female")) await assemble("male", "M");
