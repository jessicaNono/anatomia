import type { CameraBridge } from "../body-atlas/replay";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject, type ComponentRef } from "react";
import { Box3, MathUtils, PerspectiveCamera, Quaternion, Sphere, Spherical, Vector3 } from "three";
import { publishHeading } from "./cameraHeading";

export type ViewRequest = { side: "front" | "back"; nonce: number };

type Movement = {
  from: Spherical; to: Spherical; azimuth: number; fromTarget: Vector3; toTarget: Vector3;
  upRotation: Quaternion; started: number | null; duration: number; min: number; max: number;
};
/** Strong ease-in-out (quartic), close to cubic-bezier(.77, 0, .175, 1): camera moves accelerate and settle deliberately. */
const easeInOut = (t: number) => t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
/** Longer turns take longer, but never feel sluggish: 0.55 s for a nudge, 0.95 s for a half turn. */
const moveDuration = (azimuth: number, radiusChange: number) =>
  Math.min(0.95, 0.55 + 0.4 * Math.abs(azimuth) / Math.PI + 0.15 * Math.min(1, radiusChange));
const yUp = new Vector3(0, 1, 0);
const headingRotation = new Quaternion();
const headingOffset = new Vector3();
const headingFront = new Vector3();

export function frameDistances(radius: number, fov: number, aspect: number, overview: boolean, sideRadius?: number) {
  const vertical = MathUtils.degToRad(fov) / 2;
  const horizontal = Math.atan(Math.tan(vertical) * aspect);
  // With Z up, the screen's horizontal axis stays in the XY plane throughout the orbit.
  const fit = sideRadius === undefined ? radius / Math.sin(Math.min(vertical, horizontal))
    : Math.max(radius / Math.sin(vertical), radius + sideRadius / Math.tan(horizontal));
  return { fit: fit * (overview ? 1.05 : 1.47), min: fit * (overview ? 0.54 : 1.08), max: fit * (overview ? 1.65 : 2.22) };
}

export function SceneCamera({ bridge: cameraRef, box, direction, overview = false, upright = false, resetRequest, viewRequest }: {
  bridge?: RefObject<CameraBridge>;
  box: Box3;
  direction: Vector3;
  overview?: boolean;
  upright?: boolean;
  resetRequest: number;
  viewRequest?: ViewRequest | null;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const { width, height } = useThree((state) => state.size);
  const movement = useRef<Movement | null>(null);
  const previous = useRef<{ reset: number; view?: ViewRequest | null; box: Box3; overview: boolean } | null>(null);
  const offset = useRef(new Spherical());

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit || !height || !width || !(camera instanceof PerspectiveCamera)) return;
    const { center: target, radius } = box.getBoundingSphere(new Sphere());
    const sideRadius = upright && overview ? Math.hypot(box.max.x - box.min.x, box.max.y - box.min.y) / 2 : undefined;
    const { fit, min, max } = frameDistances(radius, camera.fov, width / height, overview, sideRadius);
    const last = previous.current;
    // The mobile sheet resizes the canvas both on opening and after a restore.
    // Read the normalized pose against the previous fit before replacing the bridge.
    const reframing = last && last.reset === resetRequest && last.view === viewRequest &&
      last.overview === overview && last.box.equals(box);
    const saved = cameraRef?.current.pending ?? (reframing ? cameraRef?.current.capture?.() : null);
    if (cameraRef) {
      cameraRef.current = {
        capture() {
          if (movement.current || orbit.target.distanceTo(target) > 1e-5) return null;
          const delta = camera.position.clone().sub(orbit.target);
          const zoom = MathUtils.clamp((delta.length() - min) / (max - min), 0, 1);
          return { direction: delta.normalize().toArray(), zoom };
        },
      };
    }
    const orientation = camera.position.clone().sub(orbit.target).normalize();
    if (!last || last.reset !== resetRequest || orientation.lengthSq() === 0) orientation.copy(direction);
    if (viewRequest && last?.view !== viewRequest) {
      orientation.copy(direction);
      if (viewRequest.side === "back") orientation.negate();
    }
    if (saved) orientation.fromArray(saved.direction);
    const distance = saved ? MathUtils.lerp(min, max, saved.zoom) : fit;
    const position = target.clone().addScaledVector(orientation.normalize(), distance);
    previous.current = { reset: resetRequest, view: viewRequest, box, overview };

    if (saved || !last || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      movement.current = null;
      if (saved) {
        orbit.enableDamping = false;
        orbit.update();
        orbit.enableDamping = true;
      }
      orbit.minDistance = min;
      orbit.maxDistance = max;
      camera.position.copy(position);
      orbit.target.copy(target);
      orbit.update();
      invalidate();
      return;
    }
    orbit.enableDamping = false;
    orbit.update();
    orbit.minDistance = 0;
    orbit.maxDistance = Infinity;
    const toYUp = new Quaternion().setFromUnitVectors(camera.up, yUp);
    const from = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target).applyQuaternion(toYUp));
    const to = new Spherical().setFromVector3(position.sub(target).applyQuaternion(toYUp));
    const azimuth = MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, 2 * Math.PI) - Math.PI;
    movement.current = { from, to, azimuth, fromTarget: orbit.target.clone(), toTarget: target,
      upRotation: toYUp.invert(), started: null, min, max,
      duration: moveDuration(azimuth, Math.abs(to.radius - from.radius) / Math.max(from.radius, 1)) };
    invalidate();
  }, [cameraRef, box, camera, direction, height, invalidate, overview, resetRequest, upright, viewRequest, width]);

  function stop() {
    const orbit = controls.current;
    const active = movement.current;
    if (!orbit || !active) return;
    orbit.enableDamping = true;
    orbit.minDistance = active.min;
    orbit.maxDistance = active.max;
    movement.current = null;
  }

  // Report how far the camera has orbited from this scene's front view, for the viewer dial.
  useFrame(() => {
    const orbit = controls.current;
    if (!orbit) return;
    headingRotation.setFromUnitVectors(camera.up, yUp);
    headingOffset.copy(camera.position).sub(orbit.target).applyQuaternion(headingRotation);
    headingFront.copy(direction).applyQuaternion(headingRotation);
    publishHeading(MathUtils.radToDeg(Math.atan2(headingOffset.x, headingOffset.z) - Math.atan2(headingFront.x, headingFront.z)));
  });

  useFrame(() => {
    const orbit = controls.current;
    const active = movement.current;
    if (!orbit || !active) return;
    // Clock time from the move's first frame. The render loop's delta is unusable here: after the viewer has been
    // idle (on-demand rendering) the first delta spans the whole idle period and used to finish the move in one frame.
    const now = performance.now();
    active.started ??= now;
    const progress = Math.min((now - active.started) / 1000 / active.duration, 1);
    const ease = easeInOut(progress);
    // Interpolate around the target instead of crossing through the model on a 180° turn.
    offset.current.set(
      MathUtils.lerp(active.from.radius, active.to.radius, ease),
      MathUtils.lerp(active.from.phi, active.to.phi, ease),
      active.from.theta + active.azimuth * ease,
    );
    orbit.target.lerpVectors(active.fromTarget, active.toTarget, ease);
    camera.position.setFromSpherical(offset.current).applyQuaternion(active.upRotation).add(orbit.target);
    if (progress === 1) stop();
    else invalidate();
    orbit.update();
  }, -0.5);

  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.09}
    rotateSpeed={0.68} zoomSpeed={0.8} enablePan={false}
    minPolarAngle={0.12} maxPolarAngle={Math.PI - 0.12} onStart={stop} />;
}
