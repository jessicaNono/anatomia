"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrandMark } from "../../components/BrandMark";
import { SourceLink } from "../../components/SourceLink";
import type { Locale } from "../technical-demo/anatomyData";
import { copy } from "./copy";
import {
  arms,
  csv,
  displaced,
  drawArm,
  exposureMs,
  makeTicket,
  outcome,
  plan,
  report,
  resume,
  summary,
  type Action,
  type Arm,
  type Candidate,
  type Observation,
  type Pose,
  type Run,
  type Sample,
  type Stage,
  type Trial,
} from "./protocol";
import s from "./experiment.module.css";

const Scene = dynamic(() => import("./RenalScene"), { ssr: false });
const preview: Trial = { stage: "learn", body: "male", target: "hilum", options: [] };
const zero: Pose = [0, 0, 0, 0];
type Text = typeof copy.fr;
type Recording = {
  start: number;
  pausedAt: number | null;
  interruptions: number;
  retries: number;
  actions: Action[];
  camera: Sample[];
  truncated: boolean;
};
const newRecording = (): Recording => ({
  start: 0,
  pausedAt: null,
  interruptions: 0,
  retries: 0,
  actions: [],
  camera: [],
  truncated: false,
});
function elapsed(rec: Recording) {
  return Math.max(0, Math.round((rec.pausedAt ?? performance.now()) - rec.start));
}
function saveFile(filename: string, data: unknown) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)], {
      type: typeof data === "string" ? "text/csv" : "application/json",
    }),
  );
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Setup({ c, begin }: { c: Text; begin: (run: Run) => void }) {
  const [timed, setTimed] = useState(false);
  const [arm, setArm] = useState<Arm | "random">("C");
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  async function load(file: File) {
    try {
      if (file.size > 1024) throw Error();
      begin(resume(await file.text()));
    } catch (e) {
      setMessage(e instanceof Error && e.message === "early" ? c.early : c.invalid);
    }
  }
  return (
    <>
      <div className={s.tag}>{c.exp}</div>
      <h1>{c.title}</h1>
      <p>{c.intro}</p>
      <div className={s.switcher}>
        <button aria-pressed={!timed} onClick={() => setTimed(false)}>
          {c.try}
        </button>
        <button aria-pressed={timed} onClick={() => setTimed(true)}>
          {c.timed}
        </button>
      </div>
      <p className={s.hint}>{timed ? c.timedInfo : c.demoInfo}</p>
      {!timed && (
        <label className={s.method}>
          {c.group}
          <select value={arm} onChange={(e) => setArm(e.target.value as typeof arm)}>
            {arms.map((a) => (
              <option key={a} value={a}>
                {a} · {c[a]}
              </option>
            ))}
            <option value="random">{c.random}</option>
          </select>
        </label>
      )}
      <button
        className={s.primary}
        data-start
        onClick={() =>
          begin({
            id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
              b.toString(16).padStart(2, "0"),
            ).join(""),
            arm: timed || arm === "random" ? drawArm() : arm,
            mode: timed ? "timed" : "demo",
            followUp: false,
            immediateEnd: null,
            followUpStart: null,
          })
        }
      >
        {c.start} <span aria-hidden>→</span>
      </button>
      <button className={s.secondary} onClick={() => input.current?.click()}>
        {c.resume}
      </button>
      <input
        type="file"
        accept=".json,application/json"
        hidden
        ref={input}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void load(file);
        }}
      />
      {message && <p role="alert">{message}</p>}
      <details>
        <summary>{c.protocol}</summary>
        <p>{c.note}</p>
        <p>{c.privacy}</p>
        <p>{c.limits}</p>
      </details>
    </>
  );
}

function Results({
  c,
  run,
  rows,
  locale,
  again,
  finishedAt,
}: {
  c: Text;
  run: Run;
  rows: Observation[];
  locale: Locale;
  again: () => void;
  finishedAt: number;
}) {
  const data = report(run, rows, locale, finishedAt);
  const ticket = run.mode === "timed" && !run.followUp;
  const prefix = "anatomia-01-" + run.id.slice(0, 8) + (run.followUp ? "-2" : "-1");
  return (
    <section className={s.results}>
      <span className={s.tag}>
        {c.exp} / {run.arm} · {c[run.arm]}
      </span>
      <h1>{c.result}</h1>
      <p>{ticket ? c.wait : run.mode === "demo" ? c.delay : c.follow}</p>
      {ticket && (
        <button className={s.primary} onClick={() => saveFile("retour.json", makeTicket(run))}>
          {c.ticket} ↓
        </button>
      )}
      {!ticket && (
        <div className={s.scoreGrid}>
          {(["transfer", "retention", "immediate"] as const).map((stage) => {
            const r = summary(rows, stage);
            return (
              r.total > 0 && (
                <article key={stage}>
                  <h2>{c[stage]}</h2>
                  <p>{stage === "transfer" ? c.primary : c.sameBody}</p>
                  <strong>
                    {r.hits} / {r.total}
                  </strong>
                  <p>{c.score}</p>
                  <dl>
                    {[
                      [c.mean, ((r.meanMs ?? 0) / 1000).toFixed(1) + " s"],
                      [c.error, r.placement?.distanceMm?.toFixed(1) + " mm"],
                      [c.angle, r.placement?.angleDeg + "°"],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              )
            );
          })}
        </div>
      )}
      <p>{c.limits}</p>
      <div className={s.row}>
        <button className={s.dark} onClick={() => saveFile(prefix + ".json", data)}>
          {c.download} JSON ↓
        </button>
        <button onClick={() => saveFile(prefix + ".csv", csv(data))}>{c.download} CSV ↓</button>
        <button onClick={again}>{c.again}</button>
      </div>
      <p className={s.hint}>{c.privacy}</p>
    </section>
  );
}

export default function Experiment() {
  const lang = useSearchParams().get("lang");
  const [locale, setLocale] = useState<Locale>(lang === "en" || lang === "de" ? lang : "fr");
  const c = copy[locale];
  const [run, setRun] = useState<Run | null>(null);
  const [trials, setTrials] = useState<Trial[]>([]);
  const [step, setStep] = useState(0);
  const [rows, setRows] = useState<Observation[]>([]);
  const [finishedAt, setFinished] = useState(0);
  const [choice, choose] = useState<number | null>(null);
  const [initial, setInitial] = useState<Pose>(zero);
  const [offset, setOffset] = useState<Pose>(zero);
  const [detached, setDetach] = useState(false);
  const [side, setSide] = useState(0);
  const [reset, setReset] = useState(0);
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [paused, setPause] = useState(false);
  const [remaining, setRemaining] = useState(exposureMs);
  const recorder = useRef(newRecording());
  const heading = useRef<HTMLHeadingElement>(null);
  const t = trials[step] ?? preview;
  const learn = t.stage === "learn";
  const placement = t.target === "placement";
  const timed = learn && run?.mode === "timed";
  const plate = learn && run?.arm === "A";
  const context = learn && run?.arm === "C";
  const active = !!run && !finishedAt;
  const ready = status === "ready" && !paused;
  const pose = useMemo(() => initial.map((v, i) => v + offset[i]) as Pose, [initial, offset]);
  const highlight = !active
    ? null
    : placement
      ? "left"
      : learn
        ? (t.target as Candidate)
        : choice === null
          ? null
          : t.options[choice];
  const onFail = useCallback(() => setStatus("error"), []);
  const onReady = useCallback(() => {
    const r = recorder.current;
    r.start = performance.now();

    r.pausedAt = document.hidden ? r.start : null;
    setPause(document.hidden);
    setStatus("ready");
  }, []);
  useEffect(() => {
    if (status !== "loading" || finishedAt) return;
    const timeout = setTimeout(onFail, 20000);
    return () => clearTimeout(timeout);
  }, [status, onFail, step, attempt, finishedAt]);
  function log(kind: Action["kind"], value?: number, axis?: number) {
    if (!active || !ready) return;
    const r = recorder.current;
    if (r.actions.length >= 2048) {
      r.truncated = true;
      return;
    }
    r.actions.push({ kind, value, axis, ms: elapsed(r) });
  }
  function sample(direction: number[], zoom: number) {
    const r = recorder.current;
    if (!active || r.pausedAt !== null) return;
    if (!ready || !r.start) {
      if (!r.start) r.camera[0] = { ms: 0, direction, zoom };
      return;
    }
    const ms = elapsed(r);
    if (r.camera.length && ms - r.camera.at(-1)!.ms < 100) return;
    if (r.camera.length >= 2048) {
      r.truncated = true;
      return;
    }
    r.camera.push({ ms, direction, zoom });
  }
  function prepare(next?: Trial, retrying = false) {
    const previous = recorder.current;
    recorder.current = newRecording();
    if (retrying) recorder.current.retries = previous.retries + 1;
    setStatus("loading");
    choose(null);
    setRemaining(exposureMs);
    setPause(false);
    setSide(0);
    setReset(0);
    setDetach(false);
    setOffset(zero);
    if (!retrying) setInitial(next?.target === "placement" ? displaced() : zero);
  }
  function begin(session: Run) {
    const stages: Stage[] = session.followUp
      ? ["transfer", "retention"]
      : session.mode === "demo"
        ? ["learn", "immediate", "transfer", "retention"]
        : ["learn", "immediate"];
    const tasks = stages.flatMap((stage) => plan(stage));
    setRun(session);
    setRows([]);
    setStep(0);
    setTrials(tasks);
    setFinished(0);
    prepare(tasks[0]);
  }
  function leave() {
    if (active && !window.confirm(c.exit)) return;
    setRun(null);
    setTrials([]);
    setRows([]);
    setStep(0);
    setFinished(0);
    prepare();
  }
  const advance = useCallback(() => {
    const rec = recorder.current;
    if (!ready || rec.pausedAt !== null || !run || !rec.start || (!learn && !placement && choice === null))
      return;
    const elapsedMs = elapsed(rec);
    if (timed && elapsedMs < exposureMs) return;
    const row = {
      ...t,
      ...outcome(t, choice, pose),
      initial: placement ? initial : null,
      elapsedMs,
      actions: rec.actions,
      camera: rec.camera.slice(),
      truncated: rec.truncated,
      interruptions: rec.interruptions,
      retries: rec.retries,
    };
    rec.start = 0;
    setRows((prev) => [...prev, row]);
    const now = Date.now();
    if (t.stage === "immediate" && trials[step + 1]?.stage !== "immediate")
      setRun({ ...run, immediateEnd: now });
    if (step + 1 === trials.length) {
      setFinished(now);
    } else {
      prepare(trials[step + 1]);
      setStep(step + 1);
    }
  }, [ready, run, learn, placement, choice, timed, t, pose, initial, step, trials]);
  useEffect(() => {
    if (status !== "ready" || finishedAt) return;
    const rec = recorder.current;
    function visibility() {
      if (document.hidden && rec.pausedAt === null) {
        rec.pausedAt = performance.now();
        rec.interruptions++;
        setPause(true);
      } else if (!document.hidden && rec.pausedAt !== null) {
        rec.start += performance.now() - rec.pausedAt;
        rec.pausedAt = null;
        setPause(false);
      }
    }
    document.addEventListener("visibilitychange", visibility);
    visibility();
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [status, step, finishedAt]);
  useEffect(() => {
    if (!active || !timed || !ready) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, exposureMs - elapsed(recorder.current));
      setRemaining(Math.ceil(remaining / 1000) * 1000);
      if (!remaining) advance();
    }, 100);
    return () => clearInterval(interval);
  }, [active, ready, timed, advance]);
  useEffect(() => {
    if (!run) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step, run, finishedAt]);
  function pick(name: Candidate) {
    const index = t.options.indexOf(name);
    if (ready && index >= 0) {
      log("select", index);
      choose(index);
    }
  }
  const index = trials.slice(0, step + 1).filter((r) => r.stage === t.stage).length;
  const last = step + 1 === trials.length;
  const intro = !run;
  return (
    <div className={s.root} lang={locale}>
      <header className={s.header}>
        <Link
          className={s.brand}
          href="/"
          onClick={(e) => {
            if (active && !window.confirm(c.exit)) e.preventDefault();
          }}
        >
          <BrandMark />
          Anatomia
        </Link>
        {active ? (
          <button className={s.plain} onClick={leave}>
            × {c.stop}
          </button>
        ) : (
          <Link href="/">← {c.atlas}</Link>
        )}
        <span>{c.exp}</span>
        <select
          value={locale}
          aria-label={c.language}
          disabled={!!run}
          onChange={(e) => setLocale(e.target.value as Locale)}
        >
          {["fr", "en", "de"].map((v) => (
            <option key={v} value={v}>
              {v.toUpperCase()}
            </option>
          ))}
        </select>
      </header>
      <main>
        {finishedAt && run ? (
          <Results {...{ run, c, rows, locale, finishedAt }} again={leave} />
        ) : (
          <>
            <div className={s.banner}>
              <span>{c.badge}</span>
              {run && (
                <b>
                  {run.mode === "demo" ? (step >= 9 ? c.delay : c.sim) : c.timed} · {run.arm}
                </b>
              )}
            </div>
            <div className={s.layout}>
              <section className={s.viewport} data-state={status} aria-label={c.exp}>
                <div className={s.grid} />
                <div className={s.frameTop}>
                  <span>HRA · {t.body === "male" ? "M" : "F"} / 1.10</span>
                  <span>{active ? c[t.stage] : "REN · 01"}</span>
                </div>
                {status !== "error" && (
                  <Scene
                    key={attempt}
                    step={active ? step : -1}
                    trial={t}
                    {...{ pose, side, reset, plate, context, detached, highlight, onReady, onFail }}
                    onPick={pick}
                    onCamera={sample}
                    onOrbit={() => log("orbit")}
                  />
                )}
                {!ready && (
                  <div className={s.overlay} role={status === "error" ? "alert" : "status"}>
                    {status === "error" ? (
                      <>
                        {c.failure}
                        <button
                          onClick={async () => {
                            (await import("./RenalScene")).clearRenalCache(t.body);
                            prepare(t, true);
                            retry((v) => v + 1);
                          }}
                        >
                          {c.retry}
                        </button>
                      </>
                    ) : paused ? (
                      c.pause
                    ) : (
                      c.loading
                    )}
                  </div>
                )}
                {ready && (
                  <div className={s.controls}>
                    {plate ? (
                      <>
                        {[c.front, c.back].map((name, i) => (
                          <button
                            key={i}
                            aria-pressed={i === 0 ? side <= 0 : side > 0}
                            onClick={() => {
                              setSide(i ? 1 : -1);
                              log(i ? "back" : "front");
                            }}
                          >
                            {name}
                          </button>
                        ))}
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setReset((r) => r + 1);
                            log("recenter");
                          }}
                        >
                          ◎ {c.reset}
                        </button>
                        {context && (
                          <button
                            aria-pressed={detached}
                            onClick={() => {
                              setDetach(!detached);
                              log(detached ? "restore" : "detach");
                            }}
                          >
                            {detached ? c.restore : c.detach}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </section>
              <section className={s.panel}>
                {intro ? (
                  <Setup {...{ c, begin }} />
                ) : (
                  <>
                    <div className={s.topline}>
                      <span className={s.tag}>{c[t.stage]}</span>
                      <b>
                        {index} / {learn ? 4 : 5}
                      </b>
                    </div>
                    <div className={s.progress}>
                      {Array.from({ length: learn ? 4 : 5 }, (_, i) => (
                        <i key={i} data-filled={i < index} />
                      ))}
                    </div>
                    <p className={s.sub}>
                      {learn ? c[run.arm] : t.stage === "transfer" ? c.newBody : c.sameBody}
                    </p>
                    <h1 tabIndex={-1} ref={heading}>
                      {c[t.target]}
                    </h1>
                    <p>{learn ? c.observe : placement ? c.slide : c.choose}</p>
                    {placement ? (
                      <div className={s.sliders}>
                        {c.axes.map((label, i) => (
                          <label key={label}>
                            {label}
                            <input
                              type="range"
                              min={-100}
                              max={100}
                              step={1}
                              value={offset[i]}
                              disabled={!ready}
                              onChange={(e) => {
                                const value = Number(e.target.value);
                                const next = [...offset] as Pose;
                                next[i] = value;
                                setOffset(next);
                                log("adjust", value, i);
                              }}
                            />
                            <output>
                              {offset[i]} {i === 3 ? "°" : "mm"}
                            </output>
                          </label>
                        ))}
                      </div>
                    ) : (
                      !learn && (
                        <div className={s.choices}>
                          {t.options.map((o, i) => (
                            <button
                              key={i}
                              disabled={!ready}
                              aria-label={c.option + " " + (i + 1)}
                              aria-pressed={choice === i}
                              onClick={() => pick(o)}
                            >
                              {i + 1}
                            </button>
                          ))}
                        </div>
                      )
                    )}
                    {timed ? (
                      <div className={s.timer}>
                        {c.timer}
                        <strong>{Math.ceil(remaining / 1000)} s</strong>
                      </div>
                    ) : (
                      <button
                        data-advance
                        className={s.primary}
                        onClick={advance}
                        disabled={!ready || (!learn && !placement && choice === null)}
                      >
                        {last
                          ? c.finish
                          : learn
                            ? c.next
                            : step === 8 && run.mode === "demo"
                              ? c.continue
                              : c.confirm}
                        <span aria-hidden>→</span>
                      </button>
                    )}
                    <p className={s.hint}>{plate ? c.fixed : c.drag}</p>
                  </>
                )}
              </section>
            </div>
            {intro && <h2 className={s.question}>{c.subtitle}</h2>}
          </>
        )}
        <footer className={s.footer}>
          <p>{c.local}</p>
          <p>
            HuBMAP Human Reference Atlas · United v1.10 · Kristen Browne &amp; Heidi Schlehlein ·{" "}
            <a href="/assets/anatomy/LICENSE.md">{c.source} · CC BY 4.0 ↗</a>
          </p>
          <SourceLink locale={locale} />
        </footer>
      </main>
    </div>
  );
}
