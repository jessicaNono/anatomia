import type { CameraBridge } from "./replay";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Box3, DoubleSide, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Sphere, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { useViewerTheme } from "../../components/viewerTheme";
import { SceneAnnotation, type AnnotationRef } from "../technical-demo/SceneAnnotation";
import { SceneCamera, type ViewRequest } from "../technical-demo/SceneCamera";
import { FrameStatus } from "../technical-demo/SceneFrameStatus";
import type { ExplorationMesh } from "./explorationCatalog";
import { canvasReach, createHoverTracker, partAtFace, restingPointer, screenDrift, type PartRange, type Pointer } from "./hoverTracker";

const front = new Vector3(0, -1, 0);
const noHover: ReadonlySet<string> = new Set();
/** Hover is probed once the pointer rests, not on every move: the overview holds ~400k triangles. */
const hoverRest = 60;
/** Below a pixel the cursor is still over the same spot. */
const stillPixels = 1;
/** Beyond this the model has visibly jumped (a wheel step, a recentre): the label may be wrong, so it hides at once. */
const jumpPixels = 8;
const skipRaycast = () => {};
type Parts = Record<string, ExplorationMesh>;

export type ExplorationSceneProps = {
  cameraBridge?: RefObject<CameraBridge>;
  id: string;
  visible: string[];
  parts: Parts;
  envelope: ExplorationMesh;
  selected: string | null;
  isolated: boolean;
  outline: boolean;
  zoomed: boolean;
  reset: number;
  view: ViewRequest | null;
  annotation: AnnotationRef;
  onSelect(id: string): void;
  onReady(detail: { meshes: number; triangles: number }): void;
  /** Mesh ids to light up, from a hovered list row or the hovered structure. */
  hovered?: readonly string[] | null;
  /** Fade everything else, used when the hover comes from the list. */
  hoverFocus?: boolean;
  /** The mesh under a resting mouse pointer, or null. */
  onHover?(id: string | null): void;
  /** Where the mouse already rests on the viewer when the scene mounts: it may not move again. */
  pointer?: RefObject<Pointer | null>;
};

export function clearExplorationAssets(visible: string[], parts: Parts, envelope: ExplorationMesh) {
  const files = new Set([envelope.asset, ...visible.map((id) => parts[id].asset)]);
  for (const asset of files) useGLTF.clear(asset);
}

function ViewOutline({ asset, node }: ExplorationMesh) {
  const { scene } = useGLTF(asset);
  const envelope = scene.getObjectByName(node);
  // Glass on the dark lightbox, a soft grey silhouette on the light one.
  const theme = useViewerTheme();
  const material = useMemo(() => new MeshStandardMaterial(theme === "dark"
    ? { color: "#b9dbe5", emissive: "#16323b", transparent: true, opacity: 0.2, depthWrite: false }
    : { color: "#8198a4", transparent: true, opacity: 0.23, depthWrite: false }), [theme]);
  useEffect(() => () => material.dispose(), [material]);
  if (!(envelope instanceof Mesh)) throw new Error("Missing atlas envelope");
  return <mesh dispose={null} geometry={envelope.geometry} material={material} />;
}

function addBounds(box: Box3, part: ExplorationMesh) {
  const [x0, y0, z0, x1, y1, z1] = part.boundsMm;
  box.expandByPoint(new Vector3(x0, y0, z0)).expandByPoint(new Vector3(x1, y1, z1));
  return box;
}

function setNearPlane(camera: PerspectiveCamera, value: number) {
  camera.near = value;
  camera.updateProjectionMatrix();
}

function AdaptiveNear({ box }: { box: Box3 }) {
  const camera = useThree((state) => state.camera);
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const previous = camera.near;
    setNearPlane(camera, Math.min(2, Math.max(0.001, box.getBoundingSphere(new Sphere()).radius * 0.02)));
    return () => setNearPlane(camera, previous);
  }, [box, camera]);
  return null;
}

function packMeshes(scene: Group, entries: [string, ExplorationMesh][]) {
  const nodes = new Map<string, Mesh>();
  scene.traverse((node) => {
    if (node instanceof Mesh) nodes.set(node.name, node);
  });
  return entries.map(([id, part]) => {
    const node = nodes.get(part.node);
    if (!node || !(node.material instanceof MeshStandardMaterial)) throw new Error(`Missing atlas mesh: ${part.node}`);
    return { id, geometry: node.geometry, color: node.material.color, triangles: part.triangles };
  });
}

type PackProps = {
  asset: string; entries: [string, ExplorationMesh][]; selected: string | null;
  annotation: AnnotationRef; onSelect(id: string): void; hovered: ReadonlySet<string>; hoverFocus: boolean;
};

function ExplorationPack({ asset, entries, selected, annotation, onSelect, hovered, hoverFocus }: PackProps) {
  const { scene } = useGLTF(asset);
  const source = useMemo(() => packMeshes(scene, entries), [entries, scene]);
  const batches = useMemo(() => {
    const palette = new Map<number, typeof source>();
    for (const part of source) {
      const color = part.color.getHex();
      const members = palette.get(color) ?? [];
      members.push(part);
      palette.set(color, members);
    }
    return [...palette].map(([color, members]) => {
      const merged = members.length > 1;
      const geometry = merged ? mergeGeometries(members.map((part) => part.geometry)) : members[0].geometry;
      if (!geometry) throw new Error(`Incompatible atlas geometry: ${asset}`);
      let triangles = 0;
      const ranges = members.map(({ id, triangles: count }) => ({ id, end: (triangles += count) }));
      return { geometry, merged, ranges, color,
      normal: new MeshStandardMaterial({ color, roughness: 0.76, side: DoubleSide }),
      faded: new MeshStandardMaterial({ color, roughness: 0.76, side: DoubleSide, transparent: true, opacity: 0.24, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      };
    });
  }, [asset, source]);
  const active = source.find(({ id }) => id === selected);
  const highlight = useMemo(() => {
    if (!active) return null;
    const mesh = new Mesh(active.geometry, new MeshStandardMaterial({ color: "#169b9a", roughness: 0.66, side: DoubleSide }));
    // Same ranges contract as the batches, so hover and click resolve the highlighted organ identically.
    mesh.userData.atlasRanges = [{ id: active.id, end: Infinity }] satisfies PartRange[];
    return mesh;
  }, [active]);

  // Shared hover materials: a solid accent when the rest is faded, a translucent wash over the model otherwise.
  const hoverMaterials = useMemo(() => ({
    solid: new MeshStandardMaterial({ color: "#1aa3a1", emissive: "#0b5d63", emissiveIntensity: 0.35, roughness: 0.6, side: DoubleSide }),
    wash: new MeshStandardMaterial({ color: "#2cc2bd", emissive: "#0b5d63", emissiveIntensity: 0.45, roughness: 0.6, side: DoubleSide,
      transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  }), []);
  const lit = useMemo(() => source.filter(({ id }) => hovered.has(id) && id !== selected), [hovered, selected, source]);
  const focusing = hoverFocus && hovered.size > 0;

  useEffect(() => () => highlight?.material.dispose(), [highlight]);
  useEffect(() => () => { hoverMaterials.solid.dispose(); hoverMaterials.wash.dispose(); }, [hoverMaterials]);
  useEffect(() => () => {
    for (const { geometry, merged, normal, faded } of batches) {
      if (merged) geometry.dispose();
      normal.dispose();
      faded.dispose();
    }
  }, [batches]);

  function pick(event: ThreeEvent<MouseEvent>, id: string) {
    if (event.delta > 4) return;
    event.stopPropagation();
    onSelect(id);
  }

  return <>
    {batches.filter(({ ranges }) => ranges.length > 1 || ranges[0].id !== selected).map(({ color, geometry, normal, faded, ranges }) =>
      <mesh key={color} dispose={null} geometry={geometry} material={selected || focusing ? faded : normal} userData={{ atlasRanges: ranges }} onClick={(event) => {
      const part = partAtFace(ranges, event.faceIndex);
      if (part) pick(event, part);
    }} />)}
    {lit.map(({ id, geometry }) => <mesh key={`hover-${id}`} dispose={null} geometry={geometry} raycast={skipRaycast}
      renderOrder={2} material={focusing ? hoverMaterials.solid : hoverMaterials.wash} />)}
    {highlight && active && <>
      <primitive object={highlight} onClick={(event: ThreeEvent<MouseEvent>) => pick(event, active.id)} />
      <SceneAnnotation mesh={highlight} overlay={annotation} />
    </>}
  </>;
}

/**
 * Reports the part under a resting mouse pointer. Touch input and drags never probe.
 * The camera can move while the pointer stays still (wheel zoom, damping, recentring, resize), so camera motion
 * clears the hit and the pointer is probed again once the view settles: the label never names an organ that has
 * slid out from under the cursor.
 *
 * Moves are read from the viewer around the canvas, not from the canvas: during the entrance the canvas is clipped, and
 * a clipped area receives no events. A mouse that came to rest there is probed as soon as the canvas is uncovered.
 */
function HoverProbe({ onHover, resting }: { onHover(id: string | null): void; resting?: RefObject<Pointer | null> }) {
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);
  const raycaster = useThree((state) => state.raycaster);
  const report = useRef(onHover);
  useEffect(() => { report.current = onHover; }, [onHover]);
  const get = useThree((state) => state.get);
  const tracker = useRef<ReturnType<typeof createHoverTracker> | null>(null);
  /** The 3D point that sat under the cursor at the last probe, and where the cursor was. */
  const anchor = useRef<{ point: Vector3; x: number; y: number } | null>(null);
  const projected = useMemo(() => new Vector3(), []);

  useEffect(() => {
    const element = gl.domElement;
    const surface = element.closest<HTMLElement>(".viewer-canvas") ?? element;
    const pointer = new Vector2();
    const hover = createHoverTracker({
      rest: hoverRest,
      emit(id) {
        element.style.cursor = id ? "pointer" : "";
        report.current(id);
      },
      probe(x, y) {
        const bounds = element.getBoundingClientRect();
        if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return null;
        const reach = canvasReach(document.elementFromPoint(x, y), element, surface);
        if (reach !== "open") return reach === "pending" ? undefined : null;
        pointer.set((x - bounds.left) / bounds.width * 2 - 1, -(y - bounds.top) / bounds.height * 2 + 1);
        raycaster.setFromCamera(pointer, camera);
        const targets: Mesh[] = [];
        scene.traverseVisible((node) => { if (node instanceof Mesh && node.userData.atlasRanges) targets.push(node); });
        const hit = raycaster.intersectObjects(targets, false)[0];
        // Remember what was under the cursor (or empty space at the model's depth) to tell real motion from noise.
        const target = (get().controls as { target?: Vector3 } | null)?.target;
        const depth = target ? camera.position.distanceTo(target) : camera.position.length();
        anchor.current = { point: hit ? hit.point.clone() : raycaster.ray.at(depth, new Vector3()), x, y };
        return partAtFace(hit?.object.userData.atlasRanges as PartRange[] | undefined, hit?.faceIndex);
      },
    });
    tracker.current = hover;
    const move = (event: PointerEvent) => {
      const at = restingPointer(event);
      if (at) {
        hover.pointerMove(at.x, at.y, true, 0);
        return;
      }
      gone();
    };
    const gone = () => {
      anchor.current = null;
      hover.pointerGone();
    };
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerdown", gone);
    element.addEventListener("pointerleave", gone);
    surface.addEventListener("pointerleave", gone);
    // The mouse may have come to rest while the model was still loading.
    if (resting?.current) hover.pointerMove(resting.current.x, resting.current.y, true, 0);
    return () => {
      tracker.current = null;
      anchor.current = null;
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerdown", gone);
      element.removeEventListener("pointerleave", gone);
      surface.removeEventListener("pointerleave", gone);
      element.style.cursor = "";
      if (hover.dispose()) report.current(null);
    };
  }, [camera, get, gl, raycaster, resting, scene]);

  /*
   * Runs on rendered frames only (on-demand loop), which is exactly when the view can have changed. Motion is judged
   * where the visitor is looking: how far the point under the cursor has slid on screen. Camera matrices are useless
   * for this: the controls rebuild them every frame (float noise), and after a rotation the damping keeps applying a
   * leftover nudge of ~0.001 mm on every redraw, including the redraw caused by the hover highlight itself. Both are
   * invisible, yet counting them as motion hid and re-showed the tooltip in a loop.
   */
  useFrame(() => {
    const last = anchor.current;
    if (!last) return;
    // Controls have moved the camera this frame but the renderer only refreshes its matrices later in the frame.
    camera.updateMatrixWorld();
    projected.copy(last.point).project(camera);
    const drift = screenDrift(projected, gl.domElement.getBoundingClientRect(), last);
    if (drift <= stillPixels) return;
    if (drift > jumpPixels) tracker.current?.viewMoved();
    else tracker.current?.viewNudged();
  });
  return null;
}

export function ExplorationScene({ cameraBridge, visible, parts, envelope, selected, isolated, outline, zoomed, reset, view, annotation, onSelect, onReady,
  hovered, hoverFocus = false, onHover, pointer }: ExplorationSceneProps) {
  const hoveredSet = useMemo(() => hovered?.length ? new Set(hovered) : noHover, [hovered]);
  // Only fade the model when the hovered structure is actually on screen.
  const focusing = hoverFocus && hoveredSet.size > 0 && visible.some((id) => hoveredSet.has(id));
  const packs = useMemo(() => {
    const byAsset = new Map<string, [string, ExplorationMesh][]>();
    for (const id of visible) {
      const part = parts[id];
      const list = byAsset.get(part.asset) ?? [];
      list.push([id, part]);
      byAsset.set(part.asset, list);
    }
    return byAsset;
  }, [parts, visible]);
  const overview = useMemo(() => addBounds(new Box3(), envelope), [envelope]);
  const focus = useMemo(() => {
    if (!isolated && !zoomed) return overview;
    if (selected) return addBounds(new Box3(), parts[selected]);
    return visible.reduce((box, id) => addBounds(box, parts[id]), new Box3());
  }, [isolated, overview, parts, selected, visible, zoomed]);
  const detail = useMemo(() => ({ meshes: visible.length, triangles: visible.reduce((sum, id) => sum + parts[id].triangles, 0) }), [parts, visible]);

  return <>
    {outline && !isolated && !packs.has(envelope.asset) && <ViewOutline {...envelope} />}
    {[...packs].map(([asset, entries]) => <ExplorationPack key={asset} asset={asset} entries={entries}
      selected={selected} annotation={annotation} onSelect={onSelect} hovered={hoveredSet} hoverFocus={focusing} />)}
    {onHover && <HoverProbe onHover={onHover} resting={pointer} />}
    <AdaptiveNear box={focus} />
    <SceneCamera bridge={cameraBridge} box={focus} direction={front} overview={!isolated} upright={focus === overview} resetRequest={reset} viewRequest={view} />
    <FrameStatus onReady={onReady} detail={detail} />
  </>;
}
