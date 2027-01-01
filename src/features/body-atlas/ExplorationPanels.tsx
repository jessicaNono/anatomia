import { KidneyEvidence } from "./KidneyEvidence";
import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import type { Locale } from "../technical-demo/anatomyData";
import { bodyCopy } from "./bodyCopy";
import { buildExplorationSearch, explorationBodies, explorationCatalogueUrl, explorationName, explorationRegions,
  type ExplorationBody, type ExplorationConcept, type ExplorationIndex, type ExplorationRegion, type ExplorationResult } from "./explorationCatalog";

export const explorationCopy = {
  fr: {
    title: "Atlas du corps", browse: "Parcourir les parties", explore: "Explorer dans l’atlas", search: "Nom ou identifiant FMA / FJ",
    region: "Repères par région", all: "Corps entier", head: "Tête et cou", chest: "Thorax", abdomen: "Abdomen", pelvis: "Bassin",
    back: "Dos et colonne", arms: "Membres supérieurs", legs: "Membres inférieurs", result: "résultat", results: "résultats", more: "Afficher la suite",
    allParts: "Tous les résultats", presets: "Repères", empty: "Aucun résultat dans les modèles disponibles.",
    loading: "Chargement du catalogue…", error: "Le catalogue anatomique est indisponible.", retry: "Réessayer le catalogue",
    meshes: "pièces 3D", part: "Pièces 3D", linked: "Sous-ensembles", reset: "Corps entier", backTo: "Revenir à",
    isolate: "Isoler", restore: "Remettre dans le corps", clear: "Désélectionner", outline: "Enveloppe du corps",
    zoom: "Agrandir la région", unzoom: "Voir dans le corps entier",
    education: "Atlas pédagogique · couverture partielle", guide: "Explorez une région, un organe ou une pièce dans la liste. La recherche couvre tout le catalogue.",
    inContext: "Les structures sont placées dans le corps de référence sélectionné.", source: "Source et licence", sourceIndex: "Catalogue et provenance",
    nameNote: "Libellé source affiché quand la traduction manque.", model: "Modèle de référence", undisplayed: "Certaines pièces sont accessibles dans la liste.",
    welcome: "Commencez l’exploration", startWith: "Points de départ", landmarks: "repères",
  },
  en: {
    title: "Body atlas", browse: "Browse body parts", explore: "Explore in the atlas", search: "Name or FMA / FJ identifier",
    region: "Landmarks by region", all: "Whole body", head: "Head and neck", chest: "Chest", abdomen: "Abdomen", pelvis: "Pelvis",
    back: "Back and spine", arms: "Upper limbs", legs: "Lower limbs", result: "result", results: "results", more: "Show more",
    allParts: "All results", presets: "Landmarks", empty: "No matches in the available models.",
    loading: "Loading the catalogue…", error: "The anatomy catalogue is unavailable.", retry: "Retry catalogue",
    meshes: "3D parts", part: "3D parts", linked: "Subregions", reset: "Whole body", backTo: "Back to",
    isolate: "Isolate", restore: "Restore in body", clear: "Clear selection", outline: "Body outline",
    zoom: "Zoom into region", unzoom: "View in whole body",
    education: "Educational atlas · partial coverage", guide: "Explore a region, organ or part from the list. Search covers the entire catalogue.",
    inContext: "Structures are shown in the selected reference body's coordinate frame.", source: "Source and licence", sourceIndex: "Catalogue and provenance",
    nameNote: "Source labels appear when translations are unavailable.", model: "Reference model", undisplayed: "More parts are available in the list.",
    welcome: "Start exploring", startWith: "Starting points", landmarks: "landmarks",
  },
  de: {
    title: "Körperatlas", browse: "Körperteile durchsuchen", explore: "Im Atlas erkunden", search: "Name oder FMA-/FJ-Kennung",
    region: "Landmarken nach Region", all: "Ganzer Körper", head: "Kopf und Hals", chest: "Brustkorb", abdomen: "Bauch", pelvis: "Becken",
    back: "Rücken und Wirbelsäule", arms: "Obere Extremitäten", legs: "Untere Extremitäten", result: "Treffer", results: "Treffer", more: "Weitere anzeigen",
    allParts: "Alle Treffer", presets: "Landmarken", empty: "Keine Treffer in den verfügbaren Modellen.",
    loading: "Katalog wird geladen…", error: "Der Anatomiekatalog ist nicht verfügbar.", retry: "Katalog erneut laden",
    meshes: "3D-Teile", part: "3D-Teile", linked: "Teilbereiche", reset: "Ganzer Körper", backTo: "Zurück zu",
    isolate: "Isolieren", restore: "Im Körper wiederherstellen", clear: "Auswahl aufheben", outline: "Körperkontur",
    zoom: "Region vergrößern", unzoom: "Im ganzen Körper ansehen",
    education: "Lehratlas · teilweise erfasst", guide: "Wählen Sie eine Region, ein Organ oder ein Teil aus der Liste. Die Suche erfasst den gesamten Katalog.",
    inContext: "Die Strukturen liegen im Koordinatensystem des ausgewählten Referenzkörpers.", source: "Quelle und Lizenz", sourceIndex: "Katalog und Herkunft",
    nameNote: "Ohne Übersetzung wird die Originalbezeichnung angezeigt.", model: "Referenzmodell", undisplayed: "Weitere Teile sind in der Liste verfügbar.",
    welcome: "Erkundung beginnen", startWith: "Einstiegspunkte", landmarks: "Landmarken",
  },
} as const;

const PAGE_SIZE = 48;
const noResults: ExplorationResult[] = [];
/** Heart, brain and lungs: recognisable first stops. Falls back to the first landmarks if the catalogue lacks them. */
const welcomeStarts = ["UBERON:0000948", "UBERON:0000955", "UBERON:0002048"];
const startTones = ["#b75058", "#7862ae", "#cf7d86"];

/** Hovering or focusing a row lights its structure in the model; the model lights the row back via `linked`. */
export type RowLink = { linked?: string | null; onHover?(id: string | null): void };
function rowLink(id: string, { linked, onHover }: RowLink) {
  if (!onHover) return {};
  return {
    "data-linked": linked === id || undefined,
    onPointerEnter: (event: React.PointerEvent) => { if (event.pointerType === "mouse") onHover(id); },
    onPointerLeave: (event: React.PointerEvent) => { if (event.pointerType === "mouse") onHover(null); },
    onFocus: (event: React.FocusEvent<HTMLElement>) => { if (event.currentTarget.matches(":focus-visible")) onHover(id); },
    onBlur: () => onHover(null),
  };
}

export function ExplorationBodyPicker({ body, locale, onChange }: { body: ExplorationBody; locale: Locale; onChange(body: ExplorationBody): void }) {
  const copy = bodyCopy[locale];
  return <label className="exploration-reference-picker">
    <span className="sr-only">{copy.reference}</span>
    <select className="body-reference-select" value={body} onChange={(event) => {
      const selected = explorationBodies.find((item) => item === event.target.value);
      if (selected) onChange(selected);
    }}>
      {explorationBodies.map((item) => <option value={item} key={item}>{item === "bodyparts" ? "BodyParts3D" : copy[item]}</option>)}
    </select>
  </label>;
}

export function ExplorationCatalog({ index, failure, locale, active, onRetry, onOpen, linked, onHover }: {
  index: ExplorationIndex | null; failure: boolean; locale: Locale; active: string | null; onRetry(): void; onOpen(id: string): void;
} & RowLink) {
  const link: RowLink = { linked, onHover };
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<ExplorationRegion | "all">("all");
  const [all, setAll] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const copy = explorationCopy[locale];
  const search = useMemo(() => index ? buildExplorationSearch(index, locale, false) : null, [index, locale]);
  const searching = Boolean(query.trim());
  const items = useMemo(() => search ? all || searching ? search.query(query) : search.guide(region) : noResults,
    [all, query, region, search, searching]);

  return <section className="exploration-catalog body-bones" aria-labelledby="atlas-catalogue-heading">
    <div className="panel-heading">
      <strong id="atlas-catalogue-heading">{copy.browse}</strong>
      {index && <small>{(index.bodyparts?.count ?? Object.keys(index.meshes).length).toLocaleString(locale)} {copy.meshes}</small>}
    </div>
    <label className="search-field"><span className="sr-only">{copy.search}</span>
      <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} placeholder={copy.search} />
    </label>
    <div className="exploration-filters">
      {!searching && <div className="body-bone-actions">
        <button type="button" aria-pressed={!all} onClick={() => { setAll(false); setLimit(PAGE_SIZE); }}>{copy.presets}</button>
        <button type="button" aria-pressed={all} onClick={() => { setAll(true); setLimit(PAGE_SIZE); }}>{copy.allParts}</button>
      </div>}
      {!searching && !all && <label><span className="sr-only">{copy.region}</span>
        <select value={region} onChange={(event) => { setRegion(event.target.value as ExplorationRegion | "all"); setLimit(PAGE_SIZE); }}>
          <option value="all">{copy.region}</option>
          {Object.keys(explorationRegions).filter((id) => !search || search.guide(id as ExplorationRegion).length > 0)
            .map((id) => <option value={id} key={id}>{copy[id as ExplorationRegion]}</option>)}
        </select>
      </label>}
      {(searching || all) && index && <small role="status">{items.length.toLocaleString(locale)} {items.length === 1 ? copy.result : copy.results}</small>}
    </div>
    {!index ? <div className="exploration-status" role={failure ? "alert" : "status"}>
      {failure ? <>{copy.error}<button className="cell-shortcut" onClick={onRetry}>{copy.retry}</button></> : copy.loading}
    </div> : items.length ? <div className="exploration-scroll">
      <ul className="body-bone-list" aria-label={copy.title}>
        {items.slice(0, limit).map(({ id, name, label, count, reference, mesh }) => <li key={`${id}-${Boolean(mesh)}`}>
          <button type="button" aria-pressed={active === id} onClick={() => onOpen(id)} {...rowLink(id, link)}>
            <span>{name}</span><small>{mesh && !reference ? `${id} · ` : ""}{reference ? "HRA · " : ""}{label ?? `${count} ${copy.meshes}`}</small>
          </button>
        </li>)}
      </ul>
      {items.length > limit && <button className="cell-shortcut" onClick={() => setLimit((value) => value + PAGE_SIZE)}>{copy.more}</button>}
    </div> : <p className="exploration-status" role="status">{copy.empty}</p>}
  </section>;
}

function PartList({ ids, index, active, locale, onSelect, link }: {
  ids: string[]; index: ExplorationIndex; active: string | null; locale: Locale; onSelect(id: string): void; link: RowLink;
}) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const copy = explorationCopy[locale];
  return <details className="exploration-parts">
    <summary>{copy.part} · {ids.length.toLocaleString(locale)}</summary>
    <ul className="body-bone-list">
      {ids.slice(0, limit).map((id) => <li key={id}>
        <button type="button" aria-pressed={active === id} onClick={() => onSelect(id)} {...rowLink(id, link)}>
          <span>{explorationName(id, index.meshes[id], locale)}</span><small>{index.meshes[id].reference ? index.meshes[id].ontologyId : id}</small>
        </button>
      </li>)}
    </ul>
    {ids.length > limit && <button className="cell-shortcut" onClick={() => setLimit((value) => value + PAGE_SIZE)}>{copy.more}</button>}
  </details>;
}

export function ExplorationDetails({ index, body, target, entry, selected, title, back, locale, isolated, outline, zoomed, ready,
  onHome, onBack, onOpen, onSelect, onIsolate, onOutline, onZoom, linked, onHover }: {
  index: ExplorationIndex | null; target: string | null; entry?: ExplorationConcept; selected: string | null; title: string; back?: string;
  body: ExplorationBody; locale: Locale; isolated: boolean; outline: boolean; zoomed: boolean; ready: boolean;
  onHome(): void; onBack(): void; onOpen(id: string): void; onSelect(id: string | null): void; onIsolate(): void; onOutline(): void; onZoom(): void;
} & RowLink) {
  const link: RowLink = { linked, onHover };
  const copy = explorationCopy[locale];
  const mesh = selected ? index?.meshes[selected] : undefined;
  const referenceId = entry?.reference ?? index?.frame?.reference;
  const reference = referenceId ? index?.references[referenceId] : undefined;
  const viewingSkin = Boolean(target && entry?.meshes[0] === (index?.frame?.skin ?? "FJ2810") && entry?.meshes.length === 1);
  const welcome = !target && !selected;
  const heading = selected && mesh ? explorationName(selected, mesh, locale) : welcome ? copy.welcome : title;
  const guide = useMemo(() => welcome && index ? buildExplorationSearch(index, locale, false).guide("all") : noResults, [index, locale, welcome]);
  const starts = useMemo(() => {
    const picked = welcomeStarts.map((ontology) => guide.find((item) => item.label === ontology || item.id === ontology))
      .filter((item): item is ExplorationResult => Boolean(item));
    return (picked.length ? picked : guide).slice(0, 3);
  }, [guide]);
  const kicker = body === "bodyparts" ? "BodyParts3D 4.0" : `Visible Human · ${bodyCopy[locale][body]}`;
  return <>
    {welcome ? <div className="structure-card atlas-welcome">
      <span className="section-kicker">{kicker}</span>
      <h2 id="structure-heading" tabIndex={-1} aria-live="polite">{heading}</h2>
      <p className="atlas-welcome-lead">{copy.guide}</p>
      {index && <dl className="atlas-stats">
        <div><dd>{(index.bodyparts?.count ?? Object.keys(index.meshes).length).toLocaleString(locale)}</dd><dt>{copy.meshes}</dt></div>
        {guide.length > 0 && <div><dd>{guide.length.toLocaleString(locale)}</dd><dt>{copy.landmarks}</dt></div>}
      </dl>}
      <span className="review-chip">{copy.education}</span>
    </div> : <div className="structure-card">
      <span className="section-kicker">{kicker}</span>
      <h2 id="structure-heading" tabIndex={-1} aria-live="polite">{heading}</h2>
      {entry && <p className="atlas-identifiers">{[mesh?.ontologyId ?? entry.ontologyId, selected?.startsWith("FJ") ? selected : target?.startsWith("FJ") ? target : null].filter(Boolean).join(" · ")}</p>}
      <span className="review-chip">{copy.education}</span>
    </div>}
    {welcome && <Link className="atlas-lab-entry" href={`/experience-01?lang=${locale}`} prefetch={false}>
      {{fr:"Expérience 01 · Le rein",en:"Experiment 01 · Kidney",de:"Experiment 01 · Niere"}[locale]} <span aria-hidden="true">↗</span>
    </Link>}
    {welcome && starts.length > 0 && <nav className="atlas-starts" aria-label={copy.startWith}>
      <span className="section-kicker">{copy.startWith}</span>
      <ul>{starts.map(({ id, name, count }, position) => <li key={id}>
        <button type="button" onClick={() => onOpen(id)} {...rowLink(id, link)} style={{ "--start-tone": startTones[position % startTones.length] } as CSSProperties}>
          <i aria-hidden="true" /><span>{name}<small>{count.toLocaleString(locale)} {copy.meshes}</small></span><b aria-hidden="true">→</b>
        </button>
      </li>)}</ul>
    </nav>}
    {index && entry && <div className="info-block system-info">
      <div className="body-bone-actions atlas-actions">
        {target && <button type="button" onClick={onHome}>{copy.reset}</button>}
        {back && <button type="button" onClick={onBack}>{copy.backTo} {back}</button>}
        {!viewingSkin && <button type="button" aria-pressed={outline} disabled={!ready || isolated} onClick={onOutline}>{copy.outline}</button>}
        {target && !viewingSkin && <>
          <button type="button" aria-pressed={zoomed} disabled={!ready || isolated} onClick={onZoom}>{zoomed ? copy.unzoom : copy.zoom}</button>
          <button type="button" aria-pressed={isolated} disabled={!ready} onClick={onIsolate}>{isolated ? copy.restore : copy.isolate}</button>
        </>}
        {selected && <button type="button" onClick={() => onSelect(null)}>{copy.clear}</button>}
      </div>
      {index.frame && target && (entry.ontologyId === "UBERON:0002113" || entry.ontologyId === "UBERON:0002189" ||
        mesh?.ontologyId === "UBERON:0002189") &&
        <KidneyEvidence id={mesh ? mesh.ontologyId : entry.ontologyId} locale={locale} />}
      {target && reference && <p className="atlas-position-note">{copy.inContext}</p>}
      {target && entry.initial && entry.initial.length < entry.meshes.length && <p className="atlas-position-note">{copy.undisplayed}</p>}
      {entry.children.length > 0 && <details className="exploration-parts" open={Boolean(target)}>
        <summary>{copy.linked}</summary>
        <ul className="body-bone-list">
          {entry.children.map((id) => <li key={id}><button type="button" onClick={() => onOpen(id)} {...rowLink(id, link)}>
            <span>{explorationName(id, index.concepts[id], locale)}</span><small>{index.concepts[id].meshes.length} {copy.meshes}</small>
          </button></li>)}
        </ul>
      </details>}
      {target && entry.meshes.length > 1 && <PartList key={target} ids={entry.meshes} index={index} active={selected} locale={locale} onSelect={onSelect} link={link} />}
    </div>}
    <div className="provenance-card">
      <span className="section-kicker">{copy.source}</span>
      <p>{copy.nameNote}</p>
      {reference ? <a href={reference.page} target="_blank" rel="noreferrer">{reference.credits.join(", ")} · HuBMAP Human Reference Atlas · CC BY 4.0 ↗</a>
        : <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noreferrer">BodyParts3D, © The Database Center for Life Science · CC BY 4.0 ↗</a>}
      <a href={explorationCatalogueUrl(body)}>{copy.sourceIndex} ↗</a>
    </div>
  </>;
}
