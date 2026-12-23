"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Locale } from "../technical-demo/anatomyData";
import type { LabCopy } from "./brainCopy";
import { pulseWindows, type Experiment, type Sample } from "./simulation";

const series = [
  { field: "controlE", color: "var(--lab-e)", control: true },
  { field: "controlI", color: "var(--lab-i)", control: true },
  { field: "e", color: "var(--lab-e)", control: false },
  { field: "i", color: "var(--lab-i)", control: false },
] as const;
const height = 220;
const noSubscription = () => () => {};
const margin = { left: 47, right: 17, top: 12, bottom: 30 };

function plotPoints(samples: Sample[], field: (typeof series)[number]["field"], columns: number) {
  const stride = Math.max(1, Math.ceil(samples.length / columns));
  if (stride === 1) return samples;
  const points = [samples[0]];
  // Keep the extrema in each display bucket, preserving their chronological order.
  for (let start = 1; start < samples.length - 1; start += stride) {
    let min = start, max = start;
    for (let i = start + 1; i < Math.min(start + stride, samples.length - 1); i++) {
      if (samples[i][field] < samples[min][field]) min = i;
      if (samples[i][field] > samples[max][field]) max = i;
    }
    points.push(samples[Math.min(min, max)]);
    if (min !== max) points.push(samples[Math.max(min, max)]);
  }
  points.push(samples[samples.length - 1]);
  return points;
}

export function ResponsePlot({ experiment, copy, locale, cursor, onCursor, runKey = 0 }: {
  experiment: Experiment; copy: LabCopy; locale: Locale; cursor: number; onCursor(index: number): void;
  /** Changes on every computed run, so the traces redraw to show the new result arriving. */
  runKey?: number;
}) {
  const { protocol, samples } = experiment;
  const { durationMs } = protocol;
  const probeId = useId();
  // Traces are drawn in the browser only: the simulation's last-digit float results can differ from the server's,
  // and the traces draw themselves in anyway, so there is nothing to show before hydration.
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const chart = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(550);
  useEffect(() => {
    if (!chart.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(chart.current);
    return () => observer.disconnect();
  }, []);

  const bottom = height - margin.bottom;
  const right = width - margin.right;
  const range = useMemo(() => {
    let min = 0, max = 0;
    for (const { e, i, controlE, controlI } of samples) {
      min = Math.min(e, i, controlE, controlI, min);
      max = Math.max(e, i, controlE, controlI, max);
    }
    const spacing = Math.max(0.001, (max - min) / 4);
    // Parsed rather than `10 **`: exponentiation can differ by an ulp between server and browser, breaking hydration.
    const tick = Number(`1e${Math.floor(Math.log10(spacing))}`);
    const increment = [1, 2, 5, 10].map((factor) => factor * tick).find((value) => value >= spacing)!;
    return { min: Math.floor(min / increment) * increment, max: Math.max(increment, Math.ceil(max / increment) * increment), increment };
  }, [samples]);
  const scale = useMemo(() => ({
    x: (time: number) => margin.left + time / durationMs * (right - margin.left),
    y: (value: number) => bottom - (value - range.min) / (range.max - range.min) * (bottom - margin.top),
  }), [bottom, durationMs, range, right]);
  const paths = useMemo(() => series.map(({ field }) =>
    plotPoints(samples, field, Math.max(1, right - margin.left)).map((point, index) =>
      `${index === 0 ? "M" : "L"}${scale.x(point.timeMs).toFixed(2)},${scale.y(point[field]).toFixed(2)}`
    ).join(" ")), [right, samples, scale]);
  const format = (value: number, precision: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: precision }).format(value);
  const sample = samples[cursor];
  const pulseColor = "var(--lab-pulse)";
  const yTicks = Array.from({ length: Math.round((range.max - range.min) / range.increment) + 1 },
    (_, index) => range.min + index * range.increment);
  const ticks = width > 380 ? 5 : 4;

  return <>
    <div className="lab-chart-legend">
      <span className="lab-e-key">E</span><span className="lab-i-key">I</span>
      <span className="lab-control-key">{copy.control}</span><span className="lab-pulse-key">{copy.pulseBand}</span>
    </div>
    <div ref={chart} className="lab-chart" data-samples={samples.length}>
      <span className="lab-axis-label">{copy.activity}</span>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img"
        aria-label={`${copy.response}. ${copy.activity}. ${copy.time}.`}>
        {pulseWindows(protocol).map(({ start, end }) => <rect key={start} x={scale.x(start)} y={margin.top}
          width={scale.x(end) - scale.x(start)} height={bottom - margin.top} fill={pulseColor} />)}
        {yTicks.map((tick) => <g key={tick}>
          <line x1={margin.left} x2={right} y1={scale.y(tick)} y2={scale.y(tick)} className="lab-chart-grid" />
          <text x={margin.left - 7} y={scale.y(tick) + 4} textAnchor="end">{format(tick, 3)}</text>
        </g>)}
        {Array.from({ length: ticks + 1 }, (_, index) => {
          const time = Math.round(index / ticks * durationMs);
          const x = scale.x(time);
          return <g key={index}><line x1={x} x2={x} y1={margin.top} y2={bottom} className="lab-chart-grid" />
            <text x={x} y={bottom + 19} textAnchor="middle">{format(time, 0)}</text></g>;
        })}
        <line x1={scale.x(sample.timeMs)} x2={scale.x(sample.timeMs)} y1={margin.top} y2={bottom} className="lab-chart-cursor" />
        {hydrated && series.map(({ field, color, control }, index) => <path key={`${field}-${runKey}`} d={paths[index]} stroke={color} fill="none"
          className={control ? "lab-control-trace" : "lab-trace"} pathLength={control ? undefined : 1}
          strokeWidth={control ? 1.4 : 2.4} strokeDasharray={control ? "4 4" : undefined} opacity={control ? 0.62 : 1}
          strokeLinecap="round" strokeLinejoin="round" />)}
        {hydrated && series.filter(({ control }) => !control).map(({ field, color }) => <circle key={`${field}-${runKey}`} className="lab-probe-dot" r={4}
          cx={scale.x(sample.timeMs)} cy={scale.y(sample[field])} fill={color} stroke="white" strokeWidth="1.5" />)}
      </svg>
      <span className="lab-axis-label lab-time-label">{copy.time}</span>
    </div>
    <div className="lab-probe">
      <div><label htmlFor={probeId}>{copy.probe}</label><output htmlFor={probeId}>{format(sample.timeMs, 3)} ms</output></div>
      <input id={probeId} type="range" min={0} max={samples.length - 1} step={1} value={cursor} onChange={(e) => onCursor(e.target.valueAsNumber)}
        aria-valuetext={`${format(sample.timeMs, 3)} ms`} />
    </div>
    <div className="lab-readout" aria-label={copy.probeTitle}>
      <div><span className="lab-e-key">E</span><strong>{format(sample.e, 5)}</strong></div>
      <div><span className="lab-i-key">I</span><strong>{format(sample.i, 5)}</strong></div>
      <div><span>ΔE</span><strong>{format(sample.e - sample.controlE, 5)}</strong></div>
      <div><span>ΔI</span><strong>{format(sample.i - sample.controlI, 5)}</strong></div>
    </div>
    <dl className="lab-diagnostics">
      <div><dt>P / Q</dt><dd>{format(sample.p, 4)} / {format(sample.q, 4)}</dd></div>
      <div title={copy.stepHint}><dt>{copy.stepDifference}</dt><dd>{experiment.diagnostics.maxStepDifference.toExponential(2)}</dd></div>
    </dl>
  </>;
}
