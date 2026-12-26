import {
  explorationBodies,
  explorationEntry,
  visibleExplorationMeshes,
  type ExplorationBody,
  type ExplorationIndex,
} from "./explorationCatalog";

export type Pose = { direction: number[]; zoom: number };
export type CameraBridge = { capture?: () => Pose | null; pending?: Pose };
export type SceneSelection = {
  body: ExplorationBody;
  target: string | null;
  selected: string | null;
  isolated: boolean;
  zoomed: boolean;
  outline: boolean;
  visible: string[];
};
const version = (body: ExplorationBody) =>
  body === "bodyparts" ? "BodyParts3D 4.0 / catalog-v1" : "HRA United v1.10";

async function fingerprint(index: ExplorationIndex) {
  const bytes = new TextEncoder().encode(JSON.stringify(index));
  const result = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(result), (x) => x.toString(16).padStart(2, "0")).join("");
}

export async function encodeScene(index: ExplorationIndex, selection: SceneSelection, pose: Pose) {
  return {
    schema: "anatomia.scene.v1",
    frame: "atlas-mm-Z-up",
    version: version(selection.body),
    catalogue: await fingerprint(index),
    ...selection,
    pose,
  };
}

export async function decodeScene(text: string, resolve: (body: ExplorationBody) => Promise<ExplorationIndex>) {
  if (text.length > 256000) throw Error("size");
  const s = JSON.parse(text);
  const fields = [
    "schema",
    "frame",
    "version",
    "catalogue",
    "body",
    "target",
    "selected",
    "isolated",
    "zoomed",
    "outline",
    "visible",
    "pose",
  ];
  if (
    !s ||
    s.schema !== "anatomia.scene.v1" ||
    s.frame !== "atlas-mm-Z-up" ||
    Object.keys(s).length !== fields.length ||
    !fields.every((k) => Object.hasOwn(s, k)) ||
    !explorationBodies.includes(s.body) ||
    s.version !== version(s.body) ||
    ![s.target, s.selected].every((v) => v === null || (typeof v === "string" && v.length > 0)) ||
    ![s.zoomed, s.outline, s.isolated].every((v) => typeof v === "boolean") ||
    (s.isolated && s.zoomed) ||
    (!s.target && (s.selected || s.isolated || s.zoomed))
  )
    throw Error("format");
  const d = s.pose?.direction;
  if (
    !Array.isArray(d) ||
    d.length !== 3 ||
    !d.every(Number.isFinite) ||
    Math.abs(Math.hypot(...d) - 1) > 1e-6 ||
    Math.abs(d[2]) > Math.cos(0.12) + 1e-6 ||
    Object.keys(s.pose).length !== 2 ||
    !Number.isFinite(s.pose.zoom) ||
    s.pose.zoom < 0 ||
    s.pose.zoom > 1
  )
    throw Error("camera");
  const index = await resolve(s.body);
  if ((await fingerprint(index)) !== s.catalogue) throw Error("version");
  const key = s.target ?? index.frame?.overview ?? "FMA20394";
  if (!Object.hasOwn(index.meshes, key) && !Object.hasOwn(index.concepts, key)) throw Error("target");
  const model = explorationEntry(index, key);
  if (!model || (s.selected && !model.meshes.includes(s.selected))) throw Error("part");
  const visible = visibleExplorationMeshes(model, s.selected, s.isolated, index.frame?.skin ?? "FJ2810");
  if (JSON.stringify(visible) !== JSON.stringify(s.visible)) throw Error("visibility");
  return { ...s, index } as SceneSelection & { pose: Pose; index: ExplorationIndex };
}
