import { useEffect, useRef, useState } from "react";
import { Icon } from "../../components/Icon";
import { subscribeHeading } from "./cameraHeading";

type Facing = "front" | "back" | null;

/** Which side the camera is looking at, with a wide dead zone so the pill never flickers mid-turn. */
function facingOf(heading: number): Facing {
  if (heading <= 35 || heading >= 325) return "front";
  if (heading >= 145 && heading <= 215) return "back";
  return null;
}

/** Same feel as the camera move itself: a strong ease-in-out. */
const spinEasing = "cubic-bezier(.77, 0, .175, 1)";

/**
 * Recentre with an icon that turns once while the camera travels back, so the button visibly answers the press.
 */
export function RecenterButton({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick(): void }) {
  const icon = useRef<HTMLSpanElement>(null);
  return <button type="button" className="recenter-control" disabled={disabled} onClick={() => {
    onClick();
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    icon.current?.animate?.([{ rotate: "0deg" }, { rotate: "-360deg" }], { duration: 760, easing: spinEasing });
  }}><span className="recenter-icon" ref={icon}><Icon name="recenter" size={16} /></span> {label}</button>;
}

/**
 * Front / back as one segmented control. The pill follows the camera's real heading, so it slides across while
 * the model turns, and steps aside when the visitor orbits to a side view.
 */
export function FacingSwitch({ front, back, disabled, onView }: {
  front: string; back: string; disabled?: boolean; onView(side: "front" | "back"): void;
}) {
  const [facing, setFacing] = useState<Facing>("front");
  useEffect(() => subscribeHeading((heading) => {
    const next = facingOf(heading);
    setFacing((current) => current === next ? current : next);
  }), []);

  return <div className="facing-switch" role="group" data-facing={facing ?? "side"}>
    <span className="facing-pill" aria-hidden="true" />
    <button type="button" aria-pressed={facing === "front"} disabled={disabled} onClick={() => onView("front")}>{front}</button>
    <button type="button" aria-pressed={facing === "back"} disabled={disabled} onClick={() => onView("back")}>{back}</button>
  </div>;
}
