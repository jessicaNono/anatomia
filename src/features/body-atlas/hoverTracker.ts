/** A part's triangles occupy [previous end, end) in a merged geometry's index. */
export type PartRange = { id: string; end: number };

/** Maps a raycast face to its part id. Shared by click selection and hover so both always name the same organ. */
export function partAtFace(ranges: readonly PartRange[] | undefined, face: number | null | undefined) {
  if (!ranges || typeof face !== "number") return null;
  return ranges.find(({ end }) => face < end)?.id ?? null;
}

/**
 * How many CSS pixels a 3D point has slid on screen since the cursor rested on it: its projection (normalized device
 * coordinates, as Vector3.project returns) mapped into the canvas rectangle, measured against the cursor position.
 */
export function screenDrift(ndc: { x: number; y: number }, canvas: { left: number; top: number; width: number; height: number },
  cursor: { x: number; y: number }) {
  const x = canvas.left + (ndc.x + 1) / 2 * canvas.width;
  const y = canvas.top + (1 - ndc.y) / 2 * canvas.height;
  return Math.hypot(x - cursor.x, y - cursor.y);
}

export type Pointer = { x: number; y: number };

/** Where a mouse rests on the viewer, or null when the event must not name an organ: touch, drags, and controls. */
export function restingPointer(event: Pick<PointerEvent, "pointerType" | "buttons" | "clientX" | "clientY"> & { target: unknown }): Pointer | null {
  if (event.pointerType !== "mouse" || event.buttons) return null;
  if (event.target instanceof Element && event.target.closest("button, select, input, label, a")) return null;
  return { x: event.clientX, y: event.clientY };
}

/**
 * Can the canvas be picked where `top` is the topmost element? "pending" means it will open up by itself: the entrance
 * reveal still clips the canvas (the hit falls through to a wrapper around it) or the loading card is in front.
 */
export function canvasReach(top: Element | null, canvas: Element, surface: Element): "open" | "pending" | "covered" {
  if (top === canvas) return "open";
  if (!top || !surface.contains(top)) return "covered";
  return top.contains(canvas) || top.closest(".loading-card") ? "pending" : "covered";
}

/**
 * Decides when to probe what lies under a resting mouse pointer.
 *
 * The answer depends on the pointer *and* the camera: wheel zoom, damping, keyboard recentring or a resize all move
 * the model under a still pointer. A visible jump clears the current hit; a small drift keeps it. Either way the
 * pending probe is cancelled and the last known pointer position is probed once the view has been still for `rest` ms.
 * Touch and drags never probe.
 */
export function createHoverTracker({ rest, probe, emit }: {
  rest: number;
  /** The part at this position, null for none, or undefined while the canvas cannot be reached there yet. */
  probe(x: number, y: number): string | null | undefined;
  emit(id: string | null): void;
}) {
  let pointer: Pointer | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last: string | null = null;

  const report = (id: string | null) => {
    if (id === last) return;
    last = id;
    emit(id);
  };
  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const schedule = () => {
    cancel();
    if (!pointer) return;
    const { x, y } = pointer;
    timer = setTimeout(() => {
      timer = undefined;
      const hit = probe(x, y);
      report(hit ?? null);
      // Still covered (loading, entrance reveal): the pointer may never move again, so keep looking until it opens up.
      if (hit === undefined) schedule();
    }, rest);
  };

  return {
    pointerMove(x: number, y: number, mouse: boolean, buttons: number) {
      if (!mouse || buttons) {
        pointer = null;
        cancel();
        report(null);
        return;
      }
      pointer = { x, y };
      schedule();
    },
    /** Pointer left the canvas or pressed: nothing is hovered until it moves again. */
    pointerGone() {
      pointer = null;
      cancel();
      report(null);
    },
    /** The view jumped under the pointer (zoom, recentre, turn): the old hit is stale, hide it until the view settles. */
    viewMoved() {
      report(null);
      schedule();
    },
    /**
     * The view drifted a little (damping coasting to a stop). The organ under the cursor is most likely the same, so
     * keep the label and re-check quietly once still: it only changes if the answer does. Hiding here made the tooltip
     * blink off and back on with the same name.
     */
    viewNudged() {
      schedule();
    },
    dispose() {
      cancel();
      pointer = null;
      const hadHit = last !== null;
      last = null;
      return hadHit;
    },
  };
}
