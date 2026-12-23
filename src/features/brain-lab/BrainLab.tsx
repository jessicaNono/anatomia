"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "../../components/BrandMark";
import { DonateLink } from "../../components/DonateLink";
import { Icon } from "../../components/Icon";
import { SourceLink } from "../../components/SourceLink";
import type { Locale } from "../technical-demo/anatomyData";
import { BrainViewer } from "./BrainViewer";
import { ProtocolForm } from "./ProtocolForm";
import { ResponsePlot } from "./ResponsePlot";
import { labCopy, type LabCopy } from "./brainCopy";
import {
  experimentCsv, experimentJson, importProtocol, presetProtocol, ProtocolError, simulate, type Protocol,
} from "./simulation";

const publication = "https://pmc.ncbi.nlm.nih.gov/articles/PMC1484078/";
const provider = "https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html";
const defaultCursor = (protocol: Protocol) =>
  Math.round((protocol.stimulus.onsetMs + protocol.stimulus.widthMs / 2) / protocol.stepMs);

function download(content: string, mime: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function errorText(error: ProtocolError, copy: LabCopy) {
  if (error.code !== "value") return copy.errors[error.code];
  const [group, field] = error.field.includes(".") ? error.field.split(".") : ["", error.field];
  const label = copy.fields[field as keyof LabCopy["fields"]] ?? field.toUpperCase();
  const population = group === "excitatory" ? " E" : group === "inhibitory" ? " I" : "";
  return `${copy.errors.value} « ${label}${population} ».`;
}

export function BrainLab() {
  const queryLocale = useSearchParams().get("lang");
  const [locale, setLocale] = useState<Locale>(queryLocale === "en" || queryLocale === "de" ? queryLocale : "fr");
  const [draft, setDraft] = useState(() => presetProtocol());
  const [experiment, setExperiment] = useState(() => simulate(presetProtocol()));
  const [cursor, setCursor] = useState(() => defaultCursor(draft));
  const [error, setError] = useState<ProtocolError | null>(null);
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<"completed" | "imported" | null>(null);
  const [runKey, setRunKey] = useState(0);
  const copy = labCopy[locale];
  const dirty = JSON.stringify(draft) !== JSON.stringify(experiment.protocol);

  function change(next: Protocol) {
    setDraft(next);
    setError(null);
    setNotice(null);
  }

  function run(protocol: Protocol, message: "completed" | "imported" = "completed") {
    try {
      const next = simulate(protocol);
      setExperiment(next);
      setRunKey((value) => value + 1);
      setDraft(next.protocol);
      setCursor(defaultCursor(next.protocol));
      setError(null);
      setNotice(message);
    } catch (failure) {
      setError(failure instanceof ProtocolError ? failure : new ProtocolError("numeric"));
      setNotice(null);
    }
  }

  async function load(file: File) {
    setImporting(true);
    try {
      if (file.size > 64 * 1024) throw new ProtocolError("format");
      run(importProtocol(await file.text()), "imported");
    } catch (failure) {
      setError(failure instanceof ProtocolError ? failure : new ProtocolError("format"));
      setNotice(null);
    } finally { setImporting(false); }
  }

  return <div className="brain-lab" lang={locale}>
    <header className="lab-header">
      <div className="lab-header-inner">
        <Link className="lab-brand" href="/" aria-label={`Anatomia · ${copy.atlas}`}><BrandMark /><strong>Anatomia</strong></Link>
        <Link className="lab-back" href="/"><Icon name="back" size={16} /> {copy.atlas}</Link>
        <div className="lab-language">
          <DonateLink locale={locale} />
          <select aria-label={copy.language} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
            <option value="fr">FR</option><option value="en">EN</option><option value="de">DE</option>
          </select>
        </div>
      </div>
    </header>
    <main className="lab-content">
      <div className="lab-intro">
        <div><span className="lab-kicker"><b className="plate-tag" aria-hidden="true">Pl. VII</b>BodyParts3D · Wilson–Cowan</span><h1>{copy.title}</h1><p>{copy.intro}</p></div>
        <a href="#brain-method" className="lab-method-link">{copy.sources} <span aria-hidden="true">↓</span></a>
      </div>
      <p className="lab-scope">{copy.scope}</p>
      <div className="lab-columns">
        <BrainViewer copy={copy} locale={locale} />
        <section className="lab-card lab-results" aria-labelledby="brain-result">
          <div className="lab-card-heading"><h2 id="brain-result">{copy.response}</h2><span className="lab-meta">Wilson–Cowan</span></div>
          <ResponsePlot experiment={experiment} copy={copy} locale={locale} cursor={cursor} onCursor={setCursor} runKey={runKey} />
          <div className="lab-export">
            <button type="button" onClick={() => download(experimentCsv(experiment), "text/csv;charset=utf-8", "anatomia-wilson-cowan.csv")}>{copy.csv} ↓</button>
            <button type="button" onClick={() => download(experimentJson(experiment), "application/json", "anatomia-wilson-cowan.json")}>{copy.json} ↓</button>
          </div>
          <p className="lab-status" role="status">{notice ? copy[notice] : ""}</p>
        </section>
      </div>
      <ProtocolForm copy={copy} draft={draft} dirty={dirty} error={error ? errorText(error, copy) : ""}
        importing={importing} onChange={change} onCompute={() => run(draft)} onReset={() => run(presetProtocol())} onImport={load} />
      <section id="brain-method" className="lab-method lab-card" aria-labelledby="brain-method-title">
        <h2 id="brain-method-title">{copy.sources}</h2>
        <p>{copy.model}</p>
        <div className="lab-source-links">
          <a href={publication}>{copy.published} ↗</a>
          <a href={provider}>BodyParts3D · CC BY 4.0 ↗</a>
          <SourceLink locale={locale} />
        </div>
      </section>
    </main>
  </div>;
}
