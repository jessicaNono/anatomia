"use client";
import { Suspense, useEffect, useLayoutEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { DoubleSide, Mesh, OrthographicCamera, Vector3, type Camera } from "three";
import { FrameStatus } from "../technical-demo/SceneFrameStatus";
import { SceneErrorBoundary } from "../technical-demo/SceneErrorBoundary";
import { packs, renalNodes } from "./atlas";
import type { Candidate, Pose, Trial } from "./protocol";

type Props = {
  trial: Trial;
  step: number;
  plate: boolean;
  context: boolean;
  detached: boolean;
  highlight: Candidate | null;
  pose: Pose;
  side: number;
  reset: number;
  onReady: () => void;
  onFail: () => void;
  onCamera: (dir: number[], zoom: number) => void;
  onOrbit: () => void;
  onPick: (name: Candidate) => void;
};
function setZoom(camera: Camera, value: number) {
  if (camera instanceof OrthographicCamera) camera.zoom = value;
}
function Models(props: Props) {
  const { trial, highlight, pose, plate, context, detached, side, reset, onCamera } = props;
  const [urine, skin] = useGLTF(packs(trial.body));
  const { camera, size, invalidate } = useThree();
  const nodes = useMemo(() => {
    const ids = renalNodes(trial.body);
    function geo(key: string) {
      const m = (key === ids.skin ? skin : urine).scene.getObjectByName(key);
      if (!(m instanceof Mesh)) throw Error("Missing model " + key);
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      return m.geometry;
    }
    const left = geo(ids.left),
      right = geo(ids.right);
    const pivot = left.boundingBox!.getCenter(new Vector3());
    const rightPivot = right.boundingBox!.getCenter(new Vector3());
    return {
      left,
      right,
      skin: geo(ids.skin),
      pivot,
      rightPivot,
      centre: pivot.clone().add(rightPivot).multiplyScalar(0.5),
      hilum: geo(ids.hilum),
      pelvis: geo(ids.pelvis),
      pyramid: ids.pyramid.map(geo),
    };
  }, [urine, skin, trial.body]);
  const placing = trial.target === "placement",
    pair = trial.target === "left" || placing;
  // The welcome screen never previews the target interior, even on a return visit.
  const preview = props.step < 0;
  const inBody = context && !detached;
  const showBoth = (pair || inBody) && !detached;
  const focus = preview ? nodes.rightPivot : showBoth ? nodes.centre : nodes.pivot;
  const baseZoom = Math.min(
    size.width / (placing ? 410 : inBody ? 450 : showBoth ? 278 : 180),
    size.height / (placing ? 365 : inBody ? 400 : showBoth ? 196 : 168),
  );
  useLayoutEffect(() => {
    camera.up.set(0, 0, 1);
    camera.position.set(0, -850, 0);
    camera.lookAt(0, 0, 0);
    setZoom(camera, baseZoom);
    camera.updateProjectionMatrix();
    invalidate();
  }, [baseZoom, camera, invalidate, reset]);
  useLayoutEffect(() => {
    if (!side) return;
    camera.position.set(0, side > 0 ? 850 : -850, 0);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [camera, invalidate, side]);
  useFrame(({ camera }) => onCamera(camera.position.clone().normalize().toArray(), camera.zoom / baseZoom));
  const cut = !pair && !preview;
  const rendered = preview
    ? [nodes.right]
    : [
        nodes.left,
        ...(showBoth ? [nodes.right] : []),
        ...(placing || inBody ? [nodes.skin] : []),
        ...(cut ? [nodes.hilum, nodes.pelvis, ...nodes.pyramid] : []),
      ];
  const bright = "#ffb258";
  const organ = (role: Candidate, geometry: Mesh["geometry"], opacity = 1, idx = 0) => {
    const selected = highlight === role;
    const alpha = selected ? 1 : opacity;
    return (
      <mesh
        key={role + idx}
        geometry={geometry}
        renderOrder={alpha < 1 ? 2 : 0}
        onClick={(e) => {
          if (e.delta > 4 || !trial.options.includes(role)) return;
          if (role === "cortex" && e.intersections.some((hit) => hit.object !== e.object)) return;
          e.stopPropagation();
          props.onPick(role);
        }}
      >
        <meshStandardMaterial
          color={selected ? bright : highlight ? "#9e7a80" : "#cf7068"}
          emissive={selected ? "#692614" : "#270b15"}
          roughness={0.63}
          metalness={0}
          side={DoubleSide}
          transparent={alpha < 1}
          opacity={alpha}
          depthWrite={alpha === 1}
        />
      </mesh>
    );
  };
  const [dx, dy, dz, angle] = pose;
  const p = nodes.pivot;
  return (
    <>
      <ambientLight intensity={0.68} />
      <directionalLight position={[250, -380, 440]} intensity={2.25} />
      <directionalLight position={[-250, 280, 190]} color="#cff8ff" intensity={1.85} />
      <group position={focus.clone().negate()}>
        {(inBody || placing) && (
          <mesh geometry={nodes.skin} renderOrder={3} raycast={() => {}}>
            <meshStandardMaterial transparent depthWrite={false} opacity={0.19} color="#accdd6" />
          </mesh>
        )}
        {(showBoth || preview) && organ("right", nodes.right)}
        {!preview && (
          <group position={p.clone().add(new Vector3(dx, dy, dz))} rotation={[0, (angle * Math.PI) / 180, 0]}>
            <group position={p.clone().negate()}>
              {organ(pair ? "left" : "cortex", nodes.left, cut ? 0.17 : 1)}
              {cut && (
                <>
                  {organ("hilum", nodes.hilum, 0.58)}
                  {organ("pelvis", nodes.pelvis, 0.75)}
                  {nodes.pyramid.map((g, i) => organ("pyramid", g, 0.86, i))}
                </>
              )}
            </group>
          </group>
        )}
      </group>
      {!plate && camera instanceof OrthographicCamera && (
        <OrbitControls
          enablePan={false}
          enableDamping={false}
          minZoom={baseZoom * 0.7}
          maxZoom={baseZoom * 3.1}
          onStart={props.onOrbit}
        />
      )}
      <FrameStatus
        detail={{
          meshes: rendered.length,
          triangles: rendered.reduce((n, g) => n + (g.index ?? g.attributes.position).count / 3, 0),
        }}
        onReady={props.onReady}
      />
    </>
  );
}
function ContextLoss({ fail }: { fail: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const element = gl.domElement;
    element.addEventListener("webglcontextlost", fail);
    return () => element.removeEventListener("webglcontextlost", fail);
  }, [gl, fail]);
  return null;
}
export default function RenalScene(props: Props) {
  const { onFail } = props;
  return (
    <SceneErrorBoundary onError={onFail}>
      <Canvas
        orthographic
        camera={{ position: [0, -850, 0], up: [0, 0, 1], near: 1, far: 3000 }}
        dpr={[1, 1.7]}
        frameloop="demand"
        gl={{ alpha: true, antialias: true }}
      >
        <ContextLoss fail={onFail} />
        <Suspense fallback={null}>
          <Models key={props.step} {...props} />
        </Suspense>
      </Canvas>
    </SceneErrorBoundary>
  );
}
export function clearRenalCache(body: Trial["body"]) {
  useGLTF.clear(packs(body));
}
