import { useEffect, useRef } from "react";

/** Spring tuned to trail the cursor like a hand-held lamp: soft, a touch of overshoot, settles quickly. */
const stiffness = 0.06;
const damping = 0.8;
/** How far the light may travel from the centre, as a share of the viewer size. */
const reach = 0.32;

/**
 * A pool of light inside the dark viewer that drifts towards the mouse, as if the specimen were being
 * inspected with a lamp. Purely decorative: fine pointers only, off for reduced motion, and it writes
 * `transform` straight to its own element so it stays on the compositor.
 */
export function ChamberLight() {
  const light = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = light.current;
    const host = element?.parentElement;
    if (!element || !host) return;
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const position = { x: 0, y: 0 };
    const velocity = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let frame = 0;

    const step = () => {
      for (const axis of ["x", "y"] as const) {
        velocity[axis] = (velocity[axis] + (target[axis] - position[axis]) * stiffness) * damping;
        position[axis] += velocity[axis];
      }
      element.style.transform = `translate3d(${position.x.toFixed(1)}px, ${position.y.toFixed(1)}px, 0)`;
      const moving = Math.abs(velocity.x) + Math.abs(velocity.y) > 0.05
        || Math.abs(target.x - position.x) + Math.abs(target.y - position.y) > 0.5;
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const aim = (x: number, y: number) => {
      target.x = x;
      target.y = y;
      if (!frame) frame = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = host.getBoundingClientRect();
      const dx = event.clientX - bounds.left - bounds.width / 2;
      const dy = event.clientY - bounds.top - bounds.height / 2;
      aim(Math.max(-1, Math.min(1, dx / (bounds.width / 2))) * bounds.width * reach,
        Math.max(-1, Math.min(1, dy / (bounds.height / 2))) * bounds.height * reach);
    };
    const leave = () => aim(0, 0);

    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <div className="chamber-light" ref={light} aria-hidden="true" />;
}
