"use client";

import { ContactShadows, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AtlasSkeletonOverlay, clearAtlasSkeletalOverlay, type OverlayStatus } from "../body-atlas/AtlasSkeletonOverlay";
import { BodyAtlasModel, type BodyAtlasModelProps } from "../body-atlas/BodyAtlasScene";
import { ExplorationScene, type ExplorationSceneProps } from "../body-atlas/ExplorationScene";
import { SystemScene, type SystemSceneProps } from "../body-systems/SystemScene";
import { brainAsset, brainMeshIds, isBrainMesh } from "../brain-lab/brainAnatomy";
import { cellForOrgan, cellIds, cellModels, type CellId } from "../cell-atlas/cellCatalog";
import { CellSampleModel } from "../cell-atlas/CellScene";
import { structures, type StructureKey } from "./anatomyData";
import type { SceneReadyDetail } from "./HeartScene";
import { SceneAnnotation, type AnnotationRef } from "./SceneAnnotation";
import { SceneCamera, type ViewRequest } from "./SceneCamera";
import { SceneErrorBoundary } from "./SceneErrorBoundary";

const file = "/assets/anatomy/bodyparts3d-mvp.glb";
const front = new THREE.Vector3(0, -1, 0);
const separation = new THREE.Vector3(180, 0, 0);
export type BodySceneDetail = SceneReadyDetail & { brainState: "loading" | "ready" | "error" };

type BodyModelProps = {
  selected: StructureKey | null;
  isolated: boolean;
  transparent: boolean;
  detached: boolean;
  annotationOverlay: AnnotationRef;
  resetRequest: number;
  viewRequest: ViewRequest | null;
  onSelect(key: StructureKey): void;
  onReady(detail: BodySceneDetail | SceneReadyDetail): void;
  showAtlasBones: boolean;
  overlayAttempt: number;
  onOverlayStatus(status: OverlayStatus): void;
  cellNavigation?: { overlays: Record<CellId, AnnotationRef>; open(id: CellId): void };
};

type Props = BodyModelProps & {
  representation: BodyAtlasModelProps | null; systemView?: SystemSceneProps;
  exploration?: ExplorationSceneProps; explorationPending?: boolean; cell?: CellId; onError(error: Error): void;
};

function prepareModel(scene: THREE.Group, structureOverride?: "brain") {
  const instance = scene.clone(true);
  const meshes: Array<{
    mesh: THREE.Mesh; key: StructureKey; restX: number; material: THREE.MeshPhysicalMaterial;
  }> = [];
  const parts = new Map<StructureKey, THREE.Box3>();
  const anchors = new Map<StructureKey, THREE.Mesh>();
  const anchorSizes = new Map<StructureKey, number>();
  let triangles = 0;
  instance.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const key = structureOverride ?? object.userData.structureKey as StructureKey;
    object.userData.structureKey = key;
    const skin = key === "body";
    const color = structures.find((item) => item.key === key)?.color ?? "#b06a66";
    const material = new THREE.MeshPhysicalMaterial({
      color, roughness: skin ? 0.78 : 0.54, clearcoat: skin ? 0.02 : 0.14,
      transparent: true, opacity: skin ? 0.43 : 1, depthWrite: !skin,
      side: skin ? THREE.FrontSide : THREE.DoubleSide,
    });
    object.material = material;
    object.renderOrder = skin ? 0 : 1;
    const partBox = new THREE.Box3().setFromObject(object);
    const bounds = parts.get(key) ?? new THREE.Box3();
    parts.set(key, bounds.union(partBox));
    const size = partBox.getSize(new THREE.Vector3()).lengthSq();
    if (size > (anchorSizes.get(key) ?? 0)) {
      anchors.set(key, object);
      anchorSizes.set(key, size);
    }
    triangles += (object.geometry.index?.count ?? object.geometry.getAttribute("position").count) / 3;
    meshes.push({ mesh: object, key, restX: object.position.x, material });
  });
  return { instance, meshes, parts, anchors, overview: new THREE.Box3().setFromObject(instance), triangles };
}

function BrainSource({ onLoad }: { onLoad(scene: THREE.Group): void }) {
  const { scene } = useGLTF(brainAsset);
  useLayoutEffect(() => {
    const ids = new Set<string>();
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const { fjId } = object.userData;
      if (typeof fjId !== "string" || !isBrainMesh(fjId) || ids.has(fjId)) {
        throw new Error("Unmapped brain context mesh");
      }
      ids.add(fjId);
    });
    if (ids.size !== brainMeshIds.length) throw new Error("Incomplete brain context");
    onLoad(scene);
  }, [onLoad, scene]);
  return null;
}

function BodyModel({ selected, isolated, transparent, detached, annotationOverlay, resetRequest, viewRequest, onSelect, onReady,
  showAtlasBones, overlayAttempt, onOverlayStatus, cellNavigation }: BodyModelProps) {
  const { scene } = useGLTF(file);
  const [brainSource, setBrainSource] = useState<THREE.Group | null>(null);
  const [brainFailed, setBrainFailed] = useState(false);
  const failBrain = useCallback(() => setBrainFailed(true), []);
  const readyOverlay = useCallback(() => onOverlayStatus("ready"), [onOverlayStatus]);
  const failOverlay = useCallback(() => onOverlayStatus("error"), [onOverlayStatus]);
  const model = useMemo(() => prepareModel(scene), [scene]);
  const brain = useMemo(() => brainSource && prepareModel(brainSource, "brain"), [brainSource]);
  const meshes = useMemo(() => brain ? [...model.meshes, ...brain.meshes] : model.meshes, [brain, model]);
  const brainState = brain ? "ready" : brainFailed ? "error" : "loading";

  useEffect(() => {
    if (brainState !== "loading") return;
    const timeout = window.setTimeout(failBrain, 25000);
    return () => window.clearTimeout(timeout);
  }, [brainState, failBrain]);
  useLayoutEffect(() => {
    onReady({ meshes: meshes.length, triangles: Math.round(model.triangles + (brain?.triangles ?? 0)), brainState });
  }, [brain, brainState, meshes, model, onReady]);
  useEffect(() => () => model.meshes.forEach(({ material }) => material.dispose()), [model]);
  useEffect(() => () => brain?.meshes.forEach(({ material }) => material.dispose()), [brain]);

  const focus = useMemo(() => {
    if (selected && selected !== "body" && (isolated || detached)) {
      const box = selected === "brain" ? brain?.parts.get(selected) : model.parts.get(selected);
      if (box) return detached ? box.clone().translate(separation) : box;
    }
    return model.overview;
  }, [brain, model, selected, isolated, detached]);

  useFrame((_, delta) => {
    for (const { mesh, key, restX, material } of meshes) {
      const active = key === selected;
      const skin = key === "body";
      const targetX = restX + (active && detached ? separation.x : 0);
      let opacity = skin ? 0.43 : 1;
      if (isolated && selected) opacity = active ? 1 : 0;
      else if (transparent && selected && !active) opacity = skin ? 0.23 : 0.13;
      // The render loop owns these Three.js scene objects.
      // eslint-disable-next-line react-hooks/immutability
      mesh.position.x = THREE.MathUtils.damp(mesh.position.x, targetX, 8, delta);
      material.opacity = THREE.MathUtils.damp(material.opacity, opacity, 10, delta);
      material.depthWrite = !skin && material.opacity > 0.25;
      material.emissive.setHex(active && !skin ? 0x214c58 : 0x000000);
      material.emissiveIntensity = 0.2;
      mesh.visible = material.opacity > 0.015;
    }
  }, -0.25);

  const anchor = selected === "brain" ? brain?.anchors.get(selected) : selected ? model.anchors.get(selected) : undefined;
  return <>
    {!brainFailed && <SceneErrorBoundary onError={failBrain}>
      <Suspense fallback={null}><BrainSource onLoad={setBrainSource} /></Suspense>
    </SceneErrorBoundary>}
    {showAtlasBones && <SceneErrorBoundary key={overlayAttempt} onError={failOverlay}>
      <Suspense fallback={null}>
        <AtlasSkeletonOverlay visible={!isolated && !detached} faded={transparent} onReady={readyOverlay} />
      </Suspense>
    </SceneErrorBoundary>}
    <group onClick={(event: ThreeEvent<MouseEvent>) => {
      if (event.delta > 4) return;
      const hits = event.intersections.filter(({ object }: THREE.Intersection) =>
        object instanceof THREE.Mesh && object.visible && (!isolated || object.userData.structureKey === selected),
      );
      const hit = hits.find(({ object }: THREE.Intersection) => object.userData.structureKey !== "body") ?? hits[0];
      if (hit) {
        event.stopPropagation();
        const key = hit.object.userData.structureKey as StructureKey;
        if (cellNavigation) {
          const sample = cellForOrgan(key);
          if (sample) cellNavigation.open(sample);
        } else onSelect(key);
      }
    }}>
      <primitive object={model.instance} />
      {brain && <primitive object={brain.instance} />}
    </group>
    {cellNavigation && cellIds.map((id) => {
      const { organ } = cellModels[id];
      const mesh = organ === "brain" ? brain?.anchors.get(organ) : model.anchors.get(organ as StructureKey);
      return <SceneAnnotation key={id} mesh={mesh} overlay={cellNavigation.overlays[id]} />;
    })}
    <SceneCamera box={focus} direction={front} overview={focus === model.overview} resetRequest={resetRequest} viewRequest={viewRequest} />
    <SceneAnnotation mesh={anchor} overlay={annotationOverlay} />
  </>;
}

export function clearBodyModel() {
  useGLTF.clear(file);
  useGLTF.clear(brainAsset);
  clearAtlasSkeletalOverlay();
}

function WebGLContextMonitor({ onError }: { onError(error: Error): void }) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const lost = () => onError(new Error("WebGL context lost"));
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas, onError]);
  return null;
}

export function BodyScene({ representation, systemView, exploration, explorationPending, cell, onError, ...props }: Props) {
  const contentKey = exploration ? `atlas-${exploration.id}` : explorationPending ? "atlas-pending"
    : systemView ? `system-${systemView.layer}` : cell ?? (representation ? `${representation.mode}-${representation.reference}`
    : props.cellNavigation ? "cell-sites" : "organs");
  const bodyOverview = !exploration && !explorationPending && !systemView && !representation && !cell;
  const continuous = systemView ? systemView.layer === "flow" && systemView.flow.running && !systemView.isolated : bodyOverview;
  const visible = exploration?.visible;
  const parts = exploration?.parts;
  const envelope = exploration?.envelope;
  useEffect(() => {
    if (!visible || !parts || !envelope) return;
    for (const asset of new Set([envelope.asset, ...visible.map((id) => parts[id].asset)])) useGLTF.preload(asset);
  }, [envelope, parts, visible]);
  useEffect(() => {
    if (!bodyOverview) return;
    useGLTF.preload(file);
    useGLTF.preload(brainAsset);
  }, [bodyOverview]);
  return <Canvas camera={{ position: [0, -3100, 800], up: [0, 0, 1], fov: 34, near: 2, far: 22000 }}
    frameloop={continuous ? "always" : "demand"} dpr={[1, 1.6]} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    onCreated={({ gl }) => {
      gl.setClearColor("#f5f9fb", 0);
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      gl.toneMappingExposure = 1.02;
    }}>
    <ambientLight intensity={exploration ? 0.52 : 0.9} />
    <hemisphereLight args={["#f5feff", "#b9cbd3", exploration ? 0.92 : 1.28]} />
    <directionalLight position={[800, -900, 1700]} intensity={exploration ? 1.72 : 2.05} />
    <directionalLight position={[-900, 200, 900]} intensity={exploration ? 0.58 : 0.95} color="#77d4e5" />
    {/* Back light: outlines the specimen against the dark viewer, like a lightbox. */}
    <directionalLight position={[300, 2200, 900]} intensity={exploration ? 1.35 : 1.1} color="#a8e6f0" />
    <WebGLContextMonitor onError={onError} />
    <SceneErrorBoundary key={contentKey} onError={onError}>
      <Suspense fallback={null}>
        {exploration ? <ExplorationScene {...exploration} /> : explorationPending ? null : systemView ? <SystemScene {...systemView} />
          : cell ? <CellSampleModel id={cell} resetRequest={props.resetRequest} onReady={props.onReady} />
          : representation ? <BodyAtlasModel {...representation} /> : <>
          <BodyModel {...props} />
          <ContactShadows position={[0, 0, -90]} opacity={0.12} scale={1900} blur={3} far={1000} frames={1} />
        </>}
      </Suspense>
    </SceneErrorBoundary>
  </Canvas>;
}
