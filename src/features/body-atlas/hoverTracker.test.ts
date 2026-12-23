import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { canvasReach, createHoverTracker, partAtFace, restingPointer, screenDrift } from "./hoverTracker";

/** A fake scene: what lies under the pointer depends on the "camera" (zoom level), not just on x/y. */
let underPointer: string | null | undefined = "brain";
const emitted: (string | null)[] = [];
const probe = vi.fn(() => underPointer);
const make = () => createHoverTracker({ rest: 60, probe, emit: (id) => emitted.push(id) });

beforeEach(() => {
  vi.useFakeTimers();
  underPointer = "brain";
  emitted.length = 0;
  probe.mockClear();
});
afterEach(() => vi.useRealTimers());

it("probes once the mouse rests", () => {
  const hover = make();
  hover.pointerMove(697, 304, true, 0);
  hover.pointerMove(698, 304, true, 0);
  expect(probe).not.toHaveBeenCalled();
  vi.advanceTimersByTime(60);
  expect(probe).toHaveBeenCalledOnce();
  expect(probe).toHaveBeenLastCalledWith(698, 304);
  expect(emitted).toEqual(["brain"]);
});

it("clears the label while a wheel zoom moves the model under a still pointer, then names the new organ", () => {
  const hover = make();
  hover.pointerMove(697, 304, true, 0);
  vi.advanceTimersByTime(60);
  expect(emitted).toEqual(["brain"]);

  // 13 wheel steps: the camera moves on every rendered frame while the pointer stays put.
  underPointer = "heart";
  for (let frame = 0; frame < 30; frame++) {
    hover.viewMoved();
    vi.advanceTimersByTime(16);
  }
  expect(emitted).toEqual(["brain", null]);
  expect(probe).toHaveBeenCalledOnce();

  vi.advanceTimersByTime(60);
  expect(probe).toHaveBeenCalledTimes(2);
  expect(probe).toHaveBeenLastCalledWith(697, 304);
  expect(emitted).toEqual(["brain", null, "heart"]);
});

it("cancels a pending probe when the camera starts moving (keyboard recentre)", () => {
  const hover = make();
  hover.pointerMove(10, 10, true, 0);
  vi.advanceTimersByTime(40);
  underPointer = "liver";
  hover.viewMoved();
  vi.advanceTimersByTime(40);
  expect(probe).not.toHaveBeenCalled();
  vi.advanceTimersByTime(20);
  expect(emitted).toEqual(["liver"]);
});

it("never probes for touch, drags or after the pointer has left", () => {
  const hover = make();
  hover.pointerMove(1, 1, false, 0);
  hover.pointerMove(1, 1, true, 1);
  vi.advanceTimersByTime(200);
  expect(probe).not.toHaveBeenCalled();

  hover.pointerMove(1, 1, true, 0);
  hover.pointerGone();
  hover.viewMoved();
  vi.advanceTimersByTime(200);
  expect(probe).not.toHaveBeenCalled();
});

it("keeps the label through a slow drift and only changes it if the organ under the cursor changes", () => {
  const hover = make();
  hover.pointerMove(610, 400, true, 0);
  vi.advanceTimersByTime(60);
  // Damping coasting after a rotation: a few frames of small drift, same organ underneath.
  for (let frame = 0; frame < 5; frame++) {
    hover.viewNudged();
    vi.advanceTimersByTime(16);
  }
  vi.advanceTimersByTime(60);
  expect(emitted).toEqual(["brain"]);

  underPointer = "heart";
  hover.viewNudged();
  vi.advanceTimersByTime(60);
  // Straight from one name to the other, never through "hidden".
  expect(emitted).toEqual(["brain", "heart"]);
});

it("names the organ after a single move made while the canvas was still covered", () => {
  const hover = make();
  underPointer = undefined;
  hover.pointerMove(697, 304, true, 0);
  vi.advanceTimersByTime(1000);
  expect(emitted).toEqual([]);
  underPointer = "brain";
  vi.advanceTimersByTime(60);
  expect(emitted).toEqual(["brain"]);
  // Found: no more polling.
  const calls = probe.mock.calls.length;
  vi.advanceTimersByTime(1000);
  expect(probe).toHaveBeenCalledTimes(calls);
});

it("stops waiting for the canvas once the pointer leaves or presses", () => {
  const hover = make();
  underPointer = undefined;
  hover.pointerMove(697, 304, true, 0);
  vi.advanceTimersByTime(200);
  hover.pointerGone();
  underPointer = "brain";
  vi.advanceTimersByTime(1000);
  expect(emitted).toEqual([]);
});

it("tells a canvas that is still being revealed from one covered by a control", () => {
  document.body.innerHTML = `<main><div id="viewer"><div id="wrapper"><canvas></canvas></div>
    <div class="loading-card"><p>…</p></div><button><i></i></button></div></main>`;
  const find = (selector: string) => document.querySelector(selector)!;
  const reach = (selector: string) => canvasReach(find(selector), find("canvas"), find("#viewer"));
  expect(reach("canvas")).toBe("open");
  expect(reach("#wrapper")).toBe("pending");
  expect(reach("#viewer")).toBe("pending");
  expect(reach(".loading-card p")).toBe("pending");
  expect(reach("button i")).toBe("covered");
  expect(reach("main")).toBe("covered");
  expect(canvasReach(null, find("canvas"), find("#viewer"))).toBe("covered");

  const event = { pointerType: "mouse", buttons: 0, clientX: 5, clientY: 6, target: find("#wrapper") };
  expect(restingPointer(event)).toEqual({ x: 5, y: 6 });
  expect(restingPointer({ ...event, target: find("button i") })).toBeNull();
  expect(restingPointer({ ...event, pointerType: "touch" })).toBeNull();
  expect(restingPointer({ ...event, buttons: 1 })).toBeNull();
});

it("measures motion where the cursor is, in screen pixels", () => {
  const canvas = { left: 200, top: 100, width: 800, height: 600 };
  // Centre of the canvas in normalized device coordinates is (0, 0).
  const cursor = { x: 600, y: 400 };
  expect(screenDrift({ x: 0, y: 0 }, canvas, cursor)).toBe(0);
  // Damping leftover after a rotation (~1e-3 mm at ~3.8 m): around a ten-thousandth of a pixel, i.e. still.
  expect(screenDrift({ x: 2.5e-7, y: 0 }, canvas, cursor)).toBeLessThan(1);
  // A wheel step or a recentre moves the model by many pixels.
  expect(screenDrift({ x: 0.05, y: -0.02 }, canvas, cursor)).toBeGreaterThan(20);
  // Up in device space is up on screen.
  expect(screenDrift({ x: 0, y: 1 }, canvas, { x: 600, y: 100 })).toBe(0);
});

it("resolves faces with the same mapping as click selection", () => {
  const ranges = [{ id: "brain", end: 10 }, { id: "heart", end: 25 }];
  expect(partAtFace(ranges, 0)).toBe("brain");
  expect(partAtFace(ranges, 10)).toBe("heart");
  expect(partAtFace(ranges, 25)).toBeNull();
  expect(partAtFace(ranges, undefined)).toBeNull();
  expect(partAtFace([{ id: "bladder", end: Infinity }], 9_000)).toBe("bladder");
});
