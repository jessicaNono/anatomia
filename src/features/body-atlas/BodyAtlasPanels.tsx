"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "../technical-demo/anatomyData";
import type { BodyMode } from "./BodyAtlasScene";
import type { BodyCopy } from "./bodyCopy";
import { morphologyManifest, morphologySource, profileBounds, validProfile, type MassFit, type Profile } from "./morphology";
import { boneName, isCompoundBone, references, regionName, regions, skeletonManifest, skeletonModels, skeletonSource,
  type Bone, type Reference, type Region } from "./skeleton";

const modes = ["organs", "exploration", "systems", "skeleton", "morphology", "cells"] as const;
const fields = ["age", "heightCm", "weightKg"] as const;
export const defaultProfiles: Record<Reference, Profile> = {
  female: { age: 35, heightCm: 166, weightKg: 62 },
  male: { age: 35, heightCm: 178, weightKg: 74 },
};

export function BodyViewSwitcher({ mode, reference, copy, onMode, onReference }: {
  mode: BodyMode; reference: Reference; copy: BodyCopy; onMode(mode: BodyMode): void; onReference(reference: Reference): void;
}) {
  const group = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);

  // One pill slides between modes instead of each button swapping its background.
  // Position is written straight to the element so resizes never re-render React.
  useLayoutEffect(() => {
    const host = group.current;
    const pill = indicator.current;
    if (!host || !pill) return;
    const place = () => {
      const active = host.querySelector<HTMLElement>('button[aria-pressed="true"]');
      if (!active) return;
      pill.style.translate = `${active.offsetLeft}px ${active.offsetTop}px`;
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.height = `${active.offsetHeight}px`;
      // On short phones the strip scrolls sideways: keep the active view in sight.
      const strip = host.closest<HTMLElement>(".viewer-strip");
      if (strip && strip.scrollWidth > strip.clientWidth) {
        const view = strip.getBoundingClientRect();
        const tab = active.getBoundingClientRect();
        if (tab.left < view.left || tab.right > view.right) strip.scrollLeft += tab.left - view.left - (view.width - tab.width) / 2;
      }
      if (!host.dataset.indicator) requestAnimationFrame(() => { host.dataset.indicator = "ready"; });
    };
    place();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    observer?.observe(host);
    return () => observer?.disconnect();
  }, [mode, copy]);

  return <div className="body-presentation">
    <div className="body-view-switch" role="group" aria-label={copy.view} ref={group}>
      <span className="body-view-indicator" ref={indicator} aria-hidden="true" />
      {modes.map((item) => <button key={item} type="button" aria-pressed={mode === item} onClick={() => onMode(item)}>{copy[item]}</button>)}
    </div>
    {mode !== "cells" && mode !== "systems" && mode !== "exploration" && <select className="body-reference-select" aria-label={copy.reference} value={mode === "organs" ? "atlas" : reference}
      onChange={(event) => {
        const value = event.currentTarget.value;
        if (value === "atlas") onMode("organs");
        else onReference(value as Reference);
      }}>
      <option value="atlas">{copy.atlas}</option>
      {references.map((item) => <option key={item} value={item}>{copy[item]}</option>)}
    </select>}
  </div>;
}

export function SkeletonPanel({ copy, locale, reference, bones, query, region, selected, isolated, ready,
  onQuery, onRegion, onSelect, onClear, onIsolate }: {
  copy: BodyCopy; locale: Locale; reference: Reference; bones: Bone[]; query: string; region: Region | "all";
  selected: string | null; isolated: boolean; ready: boolean;
  onQuery(query: string): void; onRegion(region: Region | "all"): void; onSelect(id: string): void;
  onClear(): void; onIsolate(): void;
}) {
  return <section className="body-bones" aria-labelledby="body-bones-heading">
    <div className="panel-heading">
      <span>Visible Human</span><strong id="body-bones-heading">{copy.select}</strong>
      <small>{skeletonModels[reference].count} {copy.elements}</small>
    </div>
    <label className="search-field"><span className="sr-only">{copy.search}</span>
      <input type="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder={copy.search} />
    </label>
    <label><span className="sr-only">{copy.regions}</span>
      <select value={region} onChange={(event) => onRegion(event.target.value as Region | "all")}>
        <option value="all">{copy.allRegions}</option>
        {regions.map((id) => <option value={id} key={id}>{regionName(id, locale)}</option>)}
      </select>
    </label>
    <div className="body-bone-actions">
      <button type="button" disabled={!selected} onClick={onClear}>{copy.allBones}</button>
      <button type="button" aria-pressed={isolated} disabled={!selected || !ready} onClick={onIsolate}>
        {isolated ? copy.restore : copy.isolate}
      </button>
    </div>
    <ul className="body-bone-list" aria-label={copy.select}>
      {bones.map((bone) => <li key={bone.id}>
        <button type="button" aria-pressed={selected === bone.id} disabled={!ready} onClick={() => onSelect(bone.id)}>
          <span>{boneName(bone.id, locale)}</span>
          {isCompoundBone(bone.id) && <small>{copy.grouped}</small>}
        </button>
      </li>)}
    </ul>
    {!bones.length && <p role="status">{copy.empty}</p>}
  </section>;
}

export function BodyProfileForm({ copy, locale, reference, profile, fit, onApply }: {
  copy: BodyCopy; locale: Locale; reference: Reference; profile: Profile; fit: MassFit | null; onApply(next: Profile): void;
}) {
  const [draft, setDraft] = useState(profile);
  const [invalid, setInvalid] = useState(false);
  const format = (value: number) => value.toLocaleString(locale, { maximumFractionDigits: 1 });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valid = validProfile(draft);
    setInvalid(!valid);
    if (valid) onApply(draft);
  }
  return <form className="body-profile" onSubmit={submit} noValidate aria-labelledby="body-profile-heading">
    <h2 id="body-profile-heading">{copy.profile}</h2>
    <div className="body-profile-fields">
      {fields.map((field) => {
        const [min, max] = profileBounds[field];
        return <label key={field}>
          <span>{copy[field]}</span>
          <input type="number" step={1} min={min} max={max} inputMode="numeric"
            value={Number.isFinite(draft[field]) ? draft[field] : ""}
            onChange={(event) => {
              setInvalid(false);
              setDraft({ ...draft, [field]: event.currentTarget.valueAsNumber });
            }} />
          <small>{min}–{max}</small>
        </label>;
      })}
    </div>
    <div className="body-bone-actions">
      <button className="body-apply" type="submit">{copy.apply}</button>
      <button type="button" onClick={() => {
        const defaults = defaultProfiles[reference];
        setInvalid(false);
        setDraft(defaults);
        onApply(defaults);
      }}>{copy.defaults}</button>
    </div>
    {invalid && <p className="body-form-error" role="alert">{copy.inputError}</p>}
    {fit && <div className="body-fit-note" role="status">
      <strong>{copy.estimated} · ≈ <span data-estimated-weight={fit.massKg}>{format(fit.massKg)} kg</span></strong>
      <small>{copy.massRange} · {format(fit.minKg)}–{format(fit.maxKg)} kg</small>
      {fit.limited && <small className="body-form-error">{copy.massLimited}</small>}
    </div>}
  </form>;
}

export function BodyReferenceDetails({ skeleton, reference, name, selected, copy }: {
  skeleton: boolean; reference: Reference; name: string; selected: string | null; copy: BodyCopy;
}) {
  const subject = skeletonModels[reference];
  return <>
    <div className="structure-card">
      <span className="section-kicker">{copy[reference]} · {skeleton ? "Visible Human" : "Anny"}</span>
      <h2 id="structure-heading" tabIndex={-1}>{name}</h2>
      {skeleton && selected && <p className="latin-name">{selected}{isCompoundBone(selected) && <> · {copy.grouped}</>}</p>}
      {skeleton && <p className="latin-name" aria-label={copy.sourceProfile}>
        {subject.age} {copy.years} · {subject.heightCm} cm · {subject.weightKg} kg
      </p>}
      <span className="review-chip">{copy.scope}</span>
    </div>
    <div className="provenance-card">
      <span className="section-kicker">{copy.source}</span>
      <p>{skeleton ? copy.boneNote : copy.morphNote}</p>
      {skeleton
        ? <a href={skeletonSource.url}>Alavi & Asseln · Visible Human · CC BY 4.0 ↗</a>
        : <a href={morphologySource.paper}>Brégier et al. · Anny 0.6.2 · Apache 2.0 ↗</a>}
      <a href={skeleton ? skeletonManifest : morphologyManifest}>{copy.geometry} ↗</a>
    </div>
  </>;
}
