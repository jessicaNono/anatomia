export const version = "anatomia.spatial.01.v1";
export const exposureMs = 15000;
export const delayMs = 7 * 86400000;
export const arms = ["A", "B", "C"] as const;
export type Arm = (typeof arms)[number];
export type Sex = "male" | "female";
export type Stage = "learn" | "immediate" | "transfer" | "retention";
export type Candidate = "left" | "right" | "hilum" | "cortex" | "pyramid" | "pelvis";
export type Target = Exclude<Candidate, "right" | "pelvis"> | "placement";
export type Trial = { stage: Stage; body: Sex; target: Target; options: Candidate[] };
export type Pose = [number, number, number, number];
export type Sample = { ms: number; direction: number[]; zoom: number };
export type Action = {
  ms: number;
  kind: "select" | "detach" | "restore" | "front" | "back" | "adjust" | "orbit" | "recenter";
  value?: number;
  axis?: number;
};
export type Observation = Trial & {
  elapsedMs: number;
  selection: Candidate | null;
  correct: boolean | null;
  initial: Pose | null;
  pose: Pose | null;
  distanceMm: number | null;
  angleDeg: number | null;
  actions: Action[];
  camera: Sample[];
  truncated: boolean;
  interruptions: number;
  retries: number;
};
export type Run = {
  id: string;
  arm: Arm;
  mode: "demo" | "timed";
  followUp: boolean;
  immediateEnd: number | null;
  followUpStart: number | null;
};
export function drawArm(random = Math.random): Arm {
  return arms[Math.floor(random() * arms.length)];
}
function shuffle<T>(input: T[], random: () => number) {
  const copy = input.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function plan(stage: Stage, random = Math.random): Trial[] {
  const targets: Target[] = ["left", "hilum", "cortex", "pyramid"];
  const order = stage === "learn" ? targets : [...shuffle(targets, random), "placement" as const];
  return order.map((target) => {
    const candidates: Candidate[] =
      target === "left" ? ["left", "right"] : ["hilum", "cortex", "pyramid", "pelvis"];
    return {
      stage,
      body: stage === "transfer" ? "female" : "male",
      target,
      options: stage === "learn" || target === "placement" ? [] : shuffle(candidates, random),
    };
  });
}
export function displaced(random = Math.random): Pose {
  const offset = () => (random() < 0.5 ? -1 : 1) * (15 + Math.floor(random() * 31));
  return [offset(), offset(), offset(), offset()];
}
export function outcome(trial: Trial, choice: number | null, pose: Pose) {
  if (trial.stage === "learn")
    return { selection: null, correct: null, pose: null, distanceMm: null, angleDeg: null };
  if (trial.target === "placement") {
    const [x, y, z, angle] = pose;
    return {
      selection: null,
      correct: null,
      pose,
      distanceMm: Math.hypot(x, y, z),
      angleDeg: Math.abs(angle),
    };
  }
  if (choice === null || !trial.options[choice]) throw Error("No selection");
  const selection = trial.options[choice];
  return { selection, correct: selection === trial.target, pose: null, distanceMm: null, angleDeg: null };
}
export function summary(rows: Observation[], stage: Stage) {
  const items = rows.filter((r) => r.stage === stage);
  const scored = items.filter((r) => r.correct !== null);
  const hits = scored.filter((r) => r.correct).length;
  return {
    stage,
    hits,
    total: scored.length,
    fraction: scored.length === 4 ? hits / 4 : null,
    meanMs: scored.length ? scored.reduce((s, r) => s + r.elapsedMs, 0) / scored.length : null,
    placement: items.find((r) => r.target === "placement") ?? null,
  };
}
// No contact information, prior scores or free text in a return ticket.
export function makeTicket(run: Run) {
  if (run.mode !== "timed" || run.followUp || !run.immediateEnd) throw Error("Incomplete visit");
  return { schema: version + ".return", id: run.id, arm: run.arm, immediateEnd: run.immediateEnd };
}
export function resume(raw: string, now = Date.now()): Run {
  if (raw.length > 1024) throw Error("invalid");
  const t = JSON.parse(raw);
  if (
    t?.schema !== version + ".return" ||
    Object.keys(t).length !== 4 ||
    typeof t.id !== "string" ||
    !/^[0-9a-f]{32}$/.test(t.id) ||
    !arms.includes(t.arm) ||
    !Number.isSafeInteger(t.immediateEnd) ||
    t.immediateEnd < 1 ||
    t.immediateEnd > now
  )
    throw Error("invalid");
  if (now - t.immediateEnd < delayMs) throw Error("early");
  return {
    id: t.id,
    arm: t.arm,
    immediateEnd: t.immediateEnd,
    followUpStart: now,
    followUp: true,
    mode: "timed",
  };
}
export function report(run: Run, rows: Observation[], language: string, finishedAt: number) {
  const delay =
    run.followUpStart !== null && run.immediateEnd !== null ? run.followUpStart - run.immediateEnd : null;
  return {
    schema: version,
    scope: "technical rehearsal only",
    review: "pending",
    ...run,
    simulatedDelay: run.mode === "demo",
    elapsedToFollowUpMs: delay,
    finishedAt,
    language,
    reference: "HRA United v1.10",
    frame: "atlas-mm-Z-up",
    exposureMs: run.mode === "timed" ? exposureMs : null,
    phases: (["immediate", "transfer", "retention"] as const)
      .map((s) => summary(rows, s))
      .filter((s) => s.total)
      .map(({ stage, hits, total, fraction, meanMs }) => ({ stage, hits, total, fraction, meanMs })),
    rows,
  };
}
export function csv(data: ReturnType<typeof report>) {
  const headers =
    "schema,scope,session,arm,mode,simulated_delay,visit,language,trial,stage,body,target,options,selection,correct,elapsed_ms,position_error_mm,angle_error_deg,camera_samples,actions,interruptions,retries,truncated,elapsed_to_followup_ms";
  return (
    [
      headers,
      ...data.rows.map((r, i) =>
        [
          data.schema,
          data.scope,
          data.id,
          data.arm,
          data.mode,
          data.simulatedDelay,
          data.followUp ? 2 : 1,
          data.language,
          i + 1,
          r.stage,
          r.body,
          r.target,
          r.options.join("|"),
          r.selection,
          r.correct,
          r.elapsedMs,
          r.distanceMm,
          r.angleDeg,
          r.camera.length,
          r.actions.length,
          r.interruptions,
          r.retries,
          r.truncated,
          data.elapsedToFollowUpMs,
        ].join(","),
      ),
    ].join("\r\n") + "\r\n"
  );
}
