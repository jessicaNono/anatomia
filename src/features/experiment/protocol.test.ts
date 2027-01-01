// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  plan,
  displaced,
  drawArm,
  outcome,
  summary,
  makeTicket,
  resume,
  delayMs,
  csv,
  report,
  type Run,
  type Observation,
} from "./protocol";

const run: Run = {
  id: "ab".repeat(16),
  arm: "B",
  mode: "timed",
  followUp: false,
  immediateEnd: 500,
  followUpStart: null,
};
const ticket = makeTicket(run);
describe("Spatial recall protocol", () => {
  it("allocates by thirds and starts each pose inside the available correction range", () => {
    expect([0, 1 / 3, 2 / 3, 0.99999].map((value) => drawArm(() => value))).toEqual(["A", "B", "C", "C"]);
    expect(displaced(() => 0)).toEqual([-15, -15, -15, -15]);
    expect(displaced(() => 0.999)).toEqual([45, 45, 45, 45]);
  });
  it("teaches the same four landmarks, then changes specimen only for transfer", () => {
    expect(plan("learn").map((t) => t.target)).toEqual(["left", "hilum", "cortex", "pyramid"]);
    for (const stage of ["immediate", "transfer", "retention"] as const) {
      const tasks = plan(stage, () => 0);
      expect(tasks.map((t) => t.target)).not.toEqual(plan(stage, () => 0.99).map((t) => t.target));
      expect(tasks).toHaveLength(5);
      expect(tasks[4].target).toBe("placement");
      for (const task of tasks.slice(0, 4)) {
        expect(task.body).toBe(stage === "transfer" ? "female" : "male");
        expect(task.options.length).toBe(task.target === "left" ? 2 : 4);
        expect(task.options.filter((v) => v === task.target)).toHaveLength(1);
        expect(() => outcome(task, null, [0, 0, 0, 0])).toThrow();
      }
    }
  });
  it("separates identification accuracy from pose and exportable trial data", () => {
    const rows: Observation[] = plan("transfer", () => 0.99).map((t, i) => ({
      ...t,
      ...outcome(t, i === 0 ? 1 : t.options.findIndex((v) => v === t.target), [3, 4, 0, -15]),
      initial: null,
      elapsedMs: 100 * (i + 1),
      camera: [],
      actions: [],
      interruptions: 0,
      retries: 0,
      truncated: false,
    }));
    expect(summary(rows.slice(0, 3), "transfer").fraction).toBeNull();
    expect(summary(rows, "transfer")).toMatchObject({
      hits: 3,
      total: 4,
      fraction: 0.75,
      meanMs: 250,
      placement: { correct: null, distanceMm: 5, angleDeg: 15 },
    });
    const data = report({ ...run, mode: "demo" }, rows, "fr", 5000);
    expect(data.simulatedDelay).toBe(true);
    expect(data.elapsedToFollowUpMs).toBeNull();
    const lines = csv(data).trim().split("\r\n");
    expect(lines).toHaveLength(6);
    expect(lines.every((l) => l.split(",").length === lines[0].split(",").length)).toBe(true);
    expect(lines[5]).toContain(",5,15,");
  });
  it("keeps the ticket minimal and checks the exact seven day boundary", () => {
    expect(Object.keys(ticket).sort()).toEqual(["arm", "id", "immediateEnd", "schema"]);
    const now = 500 + delayMs;
    expect(() => resume(JSON.stringify(ticket), now - 1)).toThrow("early");
    const second = resume(JSON.stringify(ticket), now);
    expect(second).toEqual({ ...run, followUp: true, followUpStart: now });
    expect(report(second, [], "fr", now + 7000).elapsedToFollowUpMs).toBe(delayMs);
    for (const session of [second, { ...run, mode: "demo" as const }, { ...run, immediateEnd: null }])
      expect(() => makeTicket(session)).toThrow();
  });
  it("rejects foreign, future, malformed or oversized return files", () => {
    for (const patch of [
      { arm: "D" },
      { id: "=FORMULA()" },
      { email: "extra" },
      { schema: "v0" },
      { immediateEnd: 1001 },
      { immediateEnd: -42 },
    ]) {
      expect(() => resume(JSON.stringify({ ...ticket, ...patch }), 1000)).toThrow("invalid");
    }
    expect(() => resume(" ".repeat(1025))).toThrow("invalid");
  });
});
