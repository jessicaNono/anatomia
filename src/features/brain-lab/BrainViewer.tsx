"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "../technical-demo/anatomyData";
import { useViewerTheme, ViewerThemeToggle } from "../../components/viewerTheme";
import { RecenterButton } from "../technical-demo/CameraControls";
import { CameraDial } from "../technical-demo/CameraDial";
import { ChamberLight } from "../technical-demo/ChamberLight";
import { SceneErrorBoundary } from "../technical-demo/SceneErrorBoundary";
import {
  brainAttribution, brainConcepts, brainGeometry, brainManifest, brainMeshIds, isBrainSelection,
  selectionMeshes, selectionName, wholeBrain, type BrainSelection,
} from "./brainAnatomy";
import type { LabCopy } from "./brainCopy";

const BrainScene = dynamic(() => import("./BrainScene").then((module) => module.BrainScene), { ssr: false });

export function BrainViewer({ copy, locale }: { copy: LabCopy; locale: Locale }) {
  const [selected, setSelected] = useState<BrainSelection>(wholeBrain);
  const [isolated, setIsolated] = useState(false);
  const [reset, setReset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const annotation = useRef<HTMLDivElement>(null);
  const theme = useViewerTheme();
  const ready = useCallback(() => setStatus((state) => state === "loading" ? "ready" : state), []);
  const fail = useCallback(() => setStatus("error"), []);

  useEffect(() => {
    if (status !== "loading") return;
    const timeout = window.setTimeout(fail, 25000);
    return () => window.clearTimeout(timeout);
  }, [attempt, fail, status]);

  function select(id: string) {
    if (!isBrainSelection(id)) return;
    setSelected(id);
    if (id === wholeBrain) setIsolated(false);
  }

  async function retry() {
    try {
      (await import("./BrainScene")).clearBrainAsset();
      setAttempt((value) => value + 1);
      setStatus("loading");
    } catch { fail(); }
  }

  return <section className="lab-card lab-atlas" aria-labelledby="brain-atlas">
    <div className="lab-card-heading">
      <h2 id="brain-atlas">{copy.anatomy}</h2>
      <span className="lab-meta">BodyParts3D 4.0</span>
    </div>
    <div className="lab-viewport" data-viewer-theme={theme} data-scene-state={status} data-selection={selected}
      data-visible-meshes={status === "ready" ? (isolated ? selectionMeshes(selected).length : brainMeshIds.length) : 0}>
      {status !== "error" && <SceneErrorBoundary key={attempt} onError={fail}>
        <BrainScene selected={selected} isolated={isolated} reset={reset} annotation={annotation}
          onSelect={select} onReady={ready} onError={fail} />
      </SceneErrorBoundary>}
      <ChamberLight />
      <CameraDial front="" back="" markers={false} />
      {status === "loading" && <div className="lab-scene-message" role="status">{copy.load}</div>}
      {status === "error" && <div className="lab-scene-message" role="alert">
        <span>{copy.failure}</span><button type="button" onClick={retry}>{copy.retry}</button>
      </div>}
      {status === "ready" && <div className="lab-viewport-toolbar">
        <span role="status" className="lab-load-status">{copy.ready}</span>
        <span className="lab-toolbar-actions">
          <RecenterButton label={copy.recenter} onClick={() => setReset((value) => value + 1)} />
          <ViewerThemeToggle locale={locale} />
        </span>
      </div>}
      <div className="scene-annotation" ref={annotation} aria-hidden="true">
        <span className="annotation-line" /><span className="annotation-anchor" />
        <span className="anatomy-label">{selectionName(selected, locale)}<small>{selected}</small></span>
      </div>
    </div>
    <div className="lab-atlas-fields">
      <label className="lab-field">
        <span>{copy.structures}</span>
        <select value={selected} onChange={(event) => select(event.target.value)} disabled={status !== "ready"}>
          <optgroup label="FMA">{brainConcepts.map((id) =>
            <option value={id} key={id}>{selectionName(id, locale)} · {id}</option>)}</optgroup>
          <optgroup label={copy.technical}>{brainMeshIds.map((id) =>
            <option value={id} key={id}>{id} · {brainGeometry[id].sourceName}</option>)}</optgroup>
        </select>
      </label>
      <button type="button" aria-pressed={isolated} disabled={selected === wholeBrain || status !== "ready"}
        onClick={() => setIsolated((value) => !value)}>{isolated ? copy.context : copy.isolate}</button>
    </div>
    <div className="lab-atlas-footer">
      <p>{copy.orbit}</p>
      <p>{copy.anatomyNote} <a href={brainManifest}>{copy.manifest}</a></p>
      <p className="lab-license">{brainAttribution}.</p>
    </div>
  </section>;
}
