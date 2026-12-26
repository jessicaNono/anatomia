"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BrandMark } from "../../components/BrandMark";
import { DonateLink } from "../../components/DonateLink";
import { useFitLevel } from "../../components/useFitLevel";
import { Icon } from "../../components/Icon";
import { useViewerTheme, ViewerThemeToggle } from "../../components/viewerTheme";
import { SourceLink } from "../../components/SourceLink";
import { brainContextCopy, brainNavName } from "../brain-lab/brainCopy";
import type { OverlayStatus } from "../body-atlas/AtlasSkeletonOverlay";
import { BodyProfileForm, BodyReferenceDetails, BodyViewSwitcher, SkeletonPanel, defaultProfiles } from "../body-atlas/BodyAtlasPanels";
import type { BodyMode } from "../body-atlas/BodyAtlasScene";
import { bodyCopy } from "../body-atlas/bodyCopy";
import { ExplorationBodyPicker, ExplorationCatalog, ExplorationDetails, explorationCopy } from "../body-atlas/ExplorationPanels";
import { explorationEntry, explorationName, visibleExplorationMeshes, type ExplorationBody } from "../body-atlas/explorationCatalog";
import { restingPointer, type Pointer } from "../body-atlas/hoverTracker";
import { SceneFiles } from "../body-atlas/SceneFiles";
import type { CameraBridge } from "../body-atlas/replay";
import { useExplorationIndex } from "../body-atlas/useExplorationIndex";
import { CirculationPlayer, SystemCatalog, SystemDetails, SystemLayerPicker } from "../body-systems/SystemPanels";
import { systemCopy, systemPartName, type FlowSettings, type SystemLayer } from "../body-systems/systemCatalog";
import type { SystemSceneDetail } from "../body-systems/SystemScene";
import { cellAtlasCopy, cellForOrgan, cellIds, type CellId } from "../cell-atlas/cellCatalog";
import { CellCatalog, CellDetails } from "../cell-atlas/CellPanels";
import { type MassFit, type Profile } from "../body-atlas/morphology";
import { boneName, visibleBones, type Reference, type Region } from "../body-atlas/skeleton";
import { atlasCoverage, structures, systems, ui, type Locale, type StructureKey } from "./anatomyData";
import { FacingSwitch, RecenterButton } from "./CameraControls";
import { CameraDial } from "./CameraDial";
import { ChamberLight } from "./ChamberLight";
import { LearningDialog, type LearningMode } from "./LearningDialog";
import type { BodySceneDetail } from "./BodyScene";
import type { SceneReadyDetail } from "./HeartScene";
import { heartConcepts, heartElements, heartPartElements, heartPartName, inspectionText, isHeartConcept } from "./heartParts";
import { hasOrganContext, organConcepts, organPartMeshCount, organText, relatedPartName, type ContextConcept, type ContextOrgan } from "./organContext";
import { SceneErrorBoundary } from "./SceneErrorBoundary";

const BodyScene = dynamic(() => import("./BodyScene").then((module) => module.BodyScene), { ssr: false });
const HeartScene = dynamic(() => import("./HeartScene").then((module) => module.HeartScene), { ssr: false });
const OrganScene = dynamic(() => import("./OrganScene").then((module) => module.OrganScene), { ssr: false });
const initialFlow: FlowSettings = { circuit: "both", running: false, speed: 1, reset: 0 };
const hintsStorageKey = "anatomia:gesture-hints-seen";
/** Each view is a numbered plate, as in a printed atlas. Order follows the view switcher. */
const plateModes: BodyMode[] = ["organs", "exploration", "systems", "skeleton", "morphology", "cells"];
const plateNumbers = ["I", "II", "III", "IV", "V", "VI"];
const noSubscription = () => () => {};
const readHintsSeen = () => {
  try { return Boolean(window.localStorage.getItem(hintsStorageKey)); } catch { return false; }
};

export function TechnicalDemo() {
  const [locale, setLocale] = useState<Locale>("fr");
  const [bodyMode, setBodyMode] = useState<BodyMode>("exploration");
  const [explorationBody, setExplorationBody] = useState<ExplorationBody>("male");
  const atlasCamera = useRef<CameraBridge>({});
  const [explorationHistory, setExplorationHistory] = useState<string[]>([]);
  const [explorationPart, setExplorationPart] = useState<string | null>(null);
  const [explorationIsolated, setExplorationIsolated] = useState(false);
  const [explorationOutline, setExplorationOutline] = useState(true);
  const [explorationZoomed, setExplorationZoomed] = useState(false);
  const [atlasHover, setAtlasHover] = useState<{ id: string; source: "list" | "scene" } | null>(null);
  const hoverTip = useRef<HTMLDivElement>(null);
  /** The mouse at rest on the viewer, kept across loading so the scene can name what is under it once it appears. */
  const restingMouse = useRef<Pointer | null>(null);
  const [systemLayer, setSystemLayer] = useState<SystemLayer>("flow");
  const [systemPart, setSystemPart] = useState<string | null>(null);
  const [systemQuery, setSystemQuery] = useState("");
  const [systemIsolated, setSystemIsolated] = useState(false);
  const [systemSkin, setSystemSkin] = useState(true);
  const [flow, setFlow] = useState(initialFlow);
  const [cell, setCell] = useState<CellId | null>(null);
  const [bodyReference, setBodyReference] = useState<Reference>("male");
  const [profiles, setProfiles] = useState(defaultProfiles);
  const [massFit, setMassFit] = useState<MassFit | null>(null);
  const [bone, setBone] = useState<string | null>(null);
  const [boneIsolated, setBoneIsolated] = useState(false);
  const [boneQuery, setBoneQuery] = useState("");
  const [boneRegion, setBoneRegion] = useState<Region | "all">("all");
  const [atlasBones, setAtlasBones] = useState(false);
  const [overlayStatus, setOverlayStatus] = useState<OverlayStatus>("loading");
  const [overlayAttempt, setOverlayAttempt] = useState(0);
  const [selected, setSelected] = useState<StructureKey | null>("heart");
  const [system, setSystem] = useState("all");
  const [query, setQuery] = useState("");
  const [isolated, setIsolated] = useState(false);
  const [transparent, setTransparent] = useState(false);
  const [detached, setDetached] = useState(false);
  const [annotations, setAnnotations] = useState(true);
  const [organ, setOrgan] = useState<ContextOrgan | "heart" | null>(null);
  const [heartPart, setHeartPart] = useState<string | null>(null);
  const [contextPart, setContextPart] = useState<ContextConcept | null>(null);
  const [isolatePart, setIsolatePart] = useState(false);
  const annotationOverlay = useRef<HTMLDivElement>(null);
  const viewerCanvas = useRef<HTMLDivElement>(null);
  const revealed = useRef(false);
  const heartCellOverlay = useRef<HTMLDivElement>(null);
  const brainCellOverlay = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [resetRequest, setResetRequest] = useState(0);
  const [viewRequest, setViewRequest] = useState<{ side: "front" | "back"; nonce: number } | null>(null);
  const [detail, setDetail] = useState<BodySceneDetail | SceneReadyDetail | SystemSceneDetail | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [sceneKey, setSceneKey] = useState(0);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const detailsContent = useRef<HTMLDivElement>(null);
  const detailsTrigger = useRef<HTMLButtonElement>(null);
  const [learning, setLearning] = useState<LearningMode | null>(null);
  const topbar = useRef<HTMLElement>(null);
  const closeLearning = useCallback(() => setLearning(null), []);
  const [hintsDone, setHintsDone] = useState(false);
  const viewerTheme = useViewerTheme();
  const hintsSeen = useSyncExternalStore(noSubscription, readHintsSeen, () => false);
  const hidingHints = hintsDone || hintsSeen;
  const t = ui[locale];
  const body = bodyCopy[locale];
  const cells = cellAtlasCopy[locale];
  const systemText = systemCopy[locale];
  const atlasText = explorationCopy[locale];
  const inspection = inspectionText[locale];
  const contextText = organText[locale];
  const brainText = brainContextCopy[locale];
  const brainState = detail && "brainState" in detail ? detail.brainState : "loading";
  const brainSelected = !organ && selected === "brain";
  const brainUnavailable = brainSelected && brainState !== "ready";
  const heartMode = organ === "heart";
  const contextOrgan = organ && organ !== "heart" ? organ : null;
  const contextIds = contextOrgan ? organConcepts(contextOrgan) : [];
  const cellMode = !organ && bodyMode === "cells";
  const explorationMode = !organ && bodyMode === "exploration";
  const { index: explorationIndex, failed: explorationFailed, resolve, remember, retry: retryExplorationIndex } = useExplorationIndex(explorationMode, explorationBody);
  const explorationId = explorationHistory.at(-1) ?? null;
  const explorationHome = explorationIndex?.frame?.overview ?? "FMA20394";
  const explorationTarget = explorationId ?? explorationHome;
  const skinId = explorationIndex?.frame?.skin ?? "FJ2810";
  const explorationEnvelope = explorationIndex?.meshes[skinId];
  const explorationModel = useMemo(() => explorationIndex && explorationEntry(explorationIndex, explorationTarget), [explorationIndex, explorationTarget]);
  const explorationVisible = useMemo(() => explorationModel ? visibleExplorationMeshes(explorationModel, explorationPart, explorationIsolated, skinId) : [],
    [explorationModel, explorationPart, explorationIsolated, skinId]);
  const explorationTitle = explorationModel && explorationId ? explorationName(explorationId, explorationModel, locale) : atlasText.title;
  const parentId = explorationHistory.at(-2);
  const parentEntry = explorationIndex && parentId ? explorationEntry(explorationIndex, parentId) : undefined;
  const parentName = parentId && parentEntry ? explorationName(parentId, parentEntry, locale) : undefined;
  // One hover, two surfaces: a list row lights its structure, a structure under the mouse lights its row.
  // On the overview, a hovered mesh stands for its whole landmark (the thing a click would open).
  const hoverRow = atlasHover && explorationIndex ? atlasHover.source === "scene" && !explorationId
    ? explorationIndex.meshes[atlasHover.id]?.landmark ?? atlasHover.id : atlasHover.id : null;
  const hoverEntry = hoverRow && explorationIndex ? explorationEntry(explorationIndex, hoverRow) : undefined;
  const hoverMeshes = useMemo(() => atlasHover?.source === "scene" && explorationId ? [atlasHover.id] : hoverEntry?.meshes ?? null,
    [atlasHover, explorationId, hoverEntry]);
  const hoverName = atlasHover?.source === "scene" && hoverRow && hoverEntry ? explorationName(hoverRow, hoverEntry, locale) : null;
  const hoverFromList = useCallback((id: string | null) => setAtlasHover(id ? { id, source: "list" } : null), []);
  const hoverFromScene = useCallback((id: string | null) => setAtlasHover(id ? { id, source: "scene" } : null), []);
  const atlasAnchor = explorationPart && explorationIndex ? explorationIndex.meshes[explorationPart] : null;
  const waitingForIndex = explorationMode && !explorationIndex;
  const visibleError = error || (explorationMode && explorationFailed ? atlasText.error : "");
  const systemMode = !organ && bodyMode === "systems";
  const systemParts = detail && "systemParts" in detail ? detail.systemParts : [];
  const activeSystemPart = systemParts.find(({ id }) => id === systemPart);
  const circulation = systemMode && systemLayer === "flow";
  const personalBody = !organ && (bodyMode === "skeleton" || bodyMode === "morphology");
  const skeleton = personalBody && bodyMode === "skeleton";
  const morphology = personalBody && bodyMode === "morphology";
  const profile = profiles[bodyReference];
  const bodyName = skeleton ? (bone ? boneName(bone, locale) : body.allBones) : body.morphology;
  const bones = useMemo(() => skeleton ? visibleBones(bodyReference, locale, boneRegion, boneQuery) : [],
    [bodyReference, boneQuery, boneRegion, locale, skeleton]);
  const focused = Boolean(organ || personalBody || (explorationMode && explorationId) || systemMode || cellMode || isolated || detached);
  // The top bar sheds detail step by step (see .topbar[data-fit]) until it fits: labels vary by language and the donation link is optional.
  useFitLevel(topbar, 5, [locale, focused, Boolean(organ || morphology)]);
  const current = structures.find((item) => item.key === selected) ?? null;
  const relatedCell = cellForOrgan(organ ?? selected);
  const filtered = useMemo(() => structures.filter((item) => (system === "all" || item.system === system) && `${item.name[locale]} ${item.latin}`.toLowerCase().includes(query.toLowerCase())), [locale, query, system]);
  const recenter = () => setResetRequest((value) => value + 1);

  useEffect(() => {
    if ((!personalBody && !cellMode && !systemMode && !explorationMode) || ready || error || waitingForIndex) return;
    const timer = window.setTimeout(() => setError(body.failed), 25000);
    return () => window.clearTimeout(timer);
  }, [body.failed, bodyMode, bodyReference, cell, cellMode, error, explorationMode, explorationTarget, personalBody, ready, sceneKey, systemLayer, systemMode, waitingForIndex]);

  useEffect(() => {
    if (!atlasBones || organ || personalBody || cellMode || systemMode || explorationMode || overlayStatus !== "loading") return;
    const timer = window.setTimeout(() => setOverlayStatus("error"), 25000);
    return () => window.clearTimeout(timer);
  }, [atlasBones, cellMode, explorationMode, organ, overlayAttempt, overlayStatus, personalBody, systemMode]);

  const dismissHints = () => {
    if (hidingHints) return;
    setHintsDone(true);
    try { window.localStorage.setItem(hintsStorageKey, "1"); } catch { /* storage unavailable: hide for this visit only */ }
  };

  const startScene = () => {
    setReady(false);
    setDetail(null);
    setError("");
    setViewRequest(null);
  };
  const clearBone = () => {
    setBone(null);
    setBoneIsolated(false);
  };
  const clearSystemPart = () => {
    setSystemPart(null);
    setSystemIsolated(false);
  };
  const setAtlasTarget = (path: string[]) => {
    setAtlasHover(null);
    if (path.at(-1) === explorationHistory.at(-1)) return;
    startScene();
    setExplorationHistory(path);
    setExplorationPart(null);
    setExplorationIsolated(false);
    setExplorationZoomed(false);
  };
  const changeBodyMode = (next: BodyMode) => {
    setAtlasHover(null);
    if (next === bodyMode && !organ) return;
    startScene();
    setBodyMode(next);
    setCell(null);
    setOrgan(null);
    setPlaying(false);
    setFlow(initialFlow);
    setSystemQuery("");
    clearSystemPart();
    setExplorationHistory([]);
    setExplorationPart(null);
    setExplorationIsolated(false);
    setExplorationOutline(true);
    setExplorationZoomed(false);
    setIsolated(false);
    setDetached(false);
    setLeftOpen(false);
    setRightOpen(next === "morphology");
    setMassFit(null);
    setOverlayStatus("loading");
  };
  const changeExplorationBody = (next: ExplorationBody) => {
    if (next === explorationBody) return;
    startScene();
    setExplorationBody(next);
    setExplorationHistory([]);
    setExplorationPart(null);
    setExplorationIsolated(false);
    setExplorationOutline(true);
    setExplorationZoomed(false);
    setRightOpen(false);
    if (next !== "bodyparts") { setBodyReference(next); clearBone(); }
  };
  const openExploration = (id: string, fromDetail = false, targetBody = explorationBody) => {
    if (explorationIndex && targetBody === explorationBody && !explorationEntry(explorationIndex, id)) return;
    changeBodyMode("exploration");
    changeExplorationBody(targetBody);
    if (id === explorationHome && targetBody === explorationBody) setAtlasTarget([]);
    else setAtlasTarget(fromDetail ? [...explorationHistory, id] : [id]);
    setLeftOpen(false);
    if (!fromDetail) setRightOpen(false);
  };
  const chooseExplorationPart = (id: string | null) => {
    if (id && !explorationModel?.meshes.includes(id)) return;
    setExplorationPart(id);
    if (!id) setExplorationIsolated(false);
  };
  const pickInAtlas = (id: string) => {
    if (explorationId) chooseExplorationPart(id);
    else openExploration(explorationIndex?.meshes[id]?.landmark ?? id);
  };
  const changeSystemLayer = (next: SystemLayer) => {
    if (systemLayer === next) return;
    startScene();
    clearSystemPart();
    setSystemQuery("");
    setFlow(initialFlow);
    setSystemLayer(next);
    setLeftOpen(false);
    setRightOpen(false);
  };
  const chooseSystemPart = (id: string) => {
    setSystemPart(id);
    setLeftOpen(false);
  };
  const openCirculation = () => {
    changeSystemLayer("flow");
    changeBodyMode("systems");
  };
  const openCell = (next: CellId | null) => {
    if (cellMode && next === cell) return;
    if (cellMode) startScene();
    else changeBodyMode("cells");
    setCell(next);
    setLeftOpen(false);
    setRightOpen(false);
  };
  const changeBodyReference = (reference: Reference) => {
    if (bodyMode === "organs") changeBodyMode("morphology");
    else if (reference !== bodyReference) startScene();
    if (reference === bodyReference) return;
    setBodyReference(reference);
    setExplorationBody(reference);
    clearBone();
    setMassFit(null);
  };
  const chooseBone = (id: string) => {
    setBone(id);
    if (!bones.some((item) => item.id === id)) {
      setBoneRegion("all");
      setBoneQuery("");
    }
  };
  const applyProfile = (next: Profile) => {
    setMassFit(null);
    setProfiles((previous) => ({ ...previous, [bodyReference]: { ...next } }));
  };
  const switchScene = (nextOrgan: typeof organ) => {
    startScene();
    setOverlayStatus("loading");
    setPlaying(false);
    setOrgan(nextOrgan);
    setHeartPart(null);
    setContextPart(null);
    setIsolatePart(false);
    setIsolated(false);
    setDetached(false);
    setRightOpen(false);
  };
  const resetExperience = () => {
    if (organ) switchScene(null);
    else if (explorationMode) setAtlasTarget([]);
    else if (personalBody || cellMode || systemMode) changeBodyMode("organs");
    setSelected("heart");
    setIsolated(false);
    setTransparent(false);
    setDetached(false);
    setViewRequest(null);
    setSystem("all");
    setQuery("");
    setLeftOpen(false);
    setRightOpen(false);
    recenter();
  };
  const showDetails = (focusHeading = false) => {
    setRightOpen(true);
    if (focusHeading) {
      requestAnimationFrame(() => document.getElementById("structure-heading")?.focus({ preventScroll: true }));
    }
  };
  const select = (key: StructureKey) => {
    if (key !== selected) {
      setSelected(key);
      setIsolated(false);
      setDetached(false);
      setTransparent(key !== "body");
    }
    setLeftOpen(false);
    showDetails(leftOpen);
  };
  const selectFromBody = (key: StructureKey) => {
    if (!filtered.some((item) => item.key === key)) {
      setSystem("all");
      setQuery("");
    }
    select(key);
  };
  const selectPart = (key: string | null) => {
    setHeartPart(key);
    if (key === null) setIsolatePart(false);
  };
  const selectContextPart = (id: ContextConcept | null) => {
    setContextPart(id);
    if (!id) setIsolatePart(false);
  };
  const handleReady = useCallback((value: BodySceneDetail | SceneReadyDetail | SystemSceneDetail) => { setDetail(value); setReady(true); }, []);
  const handleSceneError = useCallback((next: Error) => setError(next.message), []);
  const retryOverlay = async () => {
    try {
      (await import("../body-atlas/AtlasSkeletonOverlay")).clearAtlasSkeletalOverlay();
      setOverlayStatus("loading");
      setOverlayAttempt((value) => value + 1);
    } catch { setOverlayStatus("error"); }
  };
  const retry = async () => {
    try {
      if (heartMode) (await import("./HeartScene")).clearHeartModel();
      else if (contextOrgan) (await import("./OrganScene")).clearOrganModel();
      else if (cell) (await import("../cell-atlas/CellScene")).clearCellModel(cell);
      else if (explorationMode && explorationFailed) retryExplorationIndex();
      else if (explorationMode && explorationIndex && explorationEnvelope) {
        (await import("../body-atlas/ExplorationScene")).clearExplorationAssets(explorationVisible, explorationIndex.meshes, explorationEnvelope);
      }
      else if (systemMode) (await import("../body-systems/SystemScene")).clearSystemAsset(systemLayer);
      else if (bodyMode === "skeleton" || bodyMode === "morphology") (await import("../body-atlas/BodyAtlasScene")).clearBodyAtlasAsset(bodyMode, bodyReference);
      else (await import("./BodyScene")).clearBodyModel();
      startScene();
      setOverlayStatus("loading");
      setMassFit(null);
      setSceneKey((value) => value + 1);
    } catch (failure) {
      handleSceneError(failure instanceof Error ? failure : new Error(String(failure)));
    }
  };
  const activePart = heartMode ? heartPart : contextPart;
  const activePartName = heartMode && heartPart ? heartPartName(heartPart, locale)
    : contextPart ? (contextPart === current?.fma ? current.name[locale] : relatedPartName(contextPart, locale)) : null;
  const activeMeshCount = heartMode && heartPart ? heartPartElements(heartPart).length
    : contextPart ? organPartMeshCount(contextPart) : null;
  const annotationName = explorationMode ? (explorationPart && atlasAnchor ? explorationName(explorationPart, atlasAnchor, locale) : null)
    : cellMode ? null : systemMode ? (activeSystemPart && systemPartName(activeSystemPart, locale)) : personalBody ? (skeleton && bone ? boneName(bone, locale) : null)
    : activePartName ?? (heartMode ? inspection.wholeHeart : current?.name[locale]);
  const annotationId = explorationMode ? atlasAnchor?.ontologyId : systemMode ? activeSystemPart?.fma : personalBody ? (skeleton ? bone : null)
    : activePart ? (!heartMode || isHeartConcept(activePart) ? activePart : null) : current?.latin;
  const annotationKey = explorationMode ? explorationId : systemMode ? systemLayer : personalBody ? `${bodyMode}-${bodyReference}` : organ ?? "body";
  const bodySource = explorationMode && explorationBody !== "bodyparts" ? `Visible Human · ${body[explorationBody]}` : cell ? cells.scale : skeleton ? "Visible Human" : morphology ? "Anny" : "BodyParts3D 4.0";
  const cellOverlays = { cardiomyocyte: heartCellOverlay, "pyramidal-neuron": brainCellOverlay };
  const rightTrigger = morphology ? body.profile : personalBody || cellMode || systemMode || explorationMode ? body.details : inspection.annotation;
  const detailsButton = <button className={`mobile-info-button ${morphology ? "profile-trigger" : ""} ${circulation ? "viewer-info-button" : ""}`}
    ref={detailsTrigger} aria-label={rightTrigger} aria-controls="structure-details" aria-expanded={rightOpen}
    onClick={() => { setLeftOpen(false); setRightOpen((value) => !value); }}>{morphology ? body.profile : "i"}</button>;
  const detailsSelection = cellMode ? `cell-${cell ?? "overview"}`
    : explorationMode ? `atlas-${explorationId ?? "overview"}`
    : systemMode ? `${systemLayer}-${systemPart ?? "overview"}`
    : personalBody ? `${bodyMode}-${bodyReference}-${bone ?? ""}`
    : `${organ ?? "body"}-${selected}-${activePart ?? ""}`;

  useLayoutEffect(() => {
    const panel = detailsContent.current;
    if (!panel) return;
    panel.scrollTop = 0;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const animation = panel.animate?.(
      [{ opacity: 0.6, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 220, easing: "cubic-bezier(.23,1,.32,1)" },
    );
    return () => animation?.cancel();
  }, [detailsSelection]);

  // Signature entrance, once per visit: the first specimen is revealed head to toe behind a scan line.
  useEffect(() => {
    const host = viewerCanvas.current;
    const canvas = host?.querySelector("canvas");
    if (!ready || visibleError || revealed.current || !host || !canvas?.animate) return;
    revealed.current = true;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease" });
      return;
    }
    const timing = { duration: 1150, easing: "cubic-bezier(.65,0,.35,1)" };
    canvas.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)" }], timing);
    host.querySelector<HTMLElement>(".scan-line")?.animate([
      { transform: `translateY(${canvas.offsetTop}px)`, opacity: 0 },
      { opacity: 1, offset: 0.06 },
      { opacity: 1, offset: 0.86 },
      { transform: `translateY(${canvas.offsetTop + canvas.offsetHeight}px)`, opacity: 0 },
    ], timing);
  }, [ready, visibleError]);

  return <main className="laboratory-shell">
    <header className="topbar" ref={topbar}>
      {!organ && !morphology && <button className="mobile-panel-button" onClick={() => { setLeftOpen((v) => !v); setRightOpen(false); }} aria-label={explorationMode ? atlasText.browse : cellMode ? cells.panel : systemMode ? systemText.title : skeleton ? body.select : t.library} aria-controls="structure-library" aria-expanded={leftOpen}><Icon name="menu" /></button>}
      <a className="brand" href="#viewer" aria-label="Anatomia"><BrandMark /><span><strong>Anatomia</strong><small>Human explorer</small></span></a>
      {focused && <button className="return-button" onClick={cell ? () => openCell(null) : resetExperience}><Icon name="back" size={16} /> <span className="return-label">{t.backToBody}</span></button>}
      <nav className="main-nav"><button className="nav-active" onClick={() => explorationMode ? resetExperience() : changeBodyMode("exploration")}>{t.explore}</button><button aria-haspopup="dialog" aria-expanded={learning === "tour"} onClick={() => setLearning("tour")}>{t.learn}</button><button aria-haspopup="dialog" aria-expanded={learning === "quiz"} onClick={() => setLearning("quiz")}>{t.quiz}</button><Link href={`/cerveau?lang=${locale}`} prefetch={false}>{brainNavName[locale]}</Link></nav>
      <div className="topbar-meta">
        <span className="m0-badge">{t.badge}</span>
        <DonateLink locale={locale} />
        <select className="language-button" value={locale} onChange={(e) => setLocale(e.target.value as Locale)} aria-label={t.language}><option value="fr">FR</option><option value="en">EN</option><option value="de">DE</option></select>
        <button className="fullscreen-button" aria-label={t.fullscreen} onClick={() => document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.()}><Icon name="fullscreen" /></button>
      </div>
    </header>

    <div className={`workspace ${organ || morphology ? "organ-mode" : ""} ${heartMode ? "heart-mode" : ""} ${circulation ? "circulation-mode" : ""} ${explorationMode ? "exploration-mode" : ""}`}>
      <aside id="structure-library" className={`left-panel ${leftOpen ? "panel-open" : ""}`}>
        {cellMode ? <CellCatalog id={cell} copy={cells} onOpen={openCell} />
          : explorationMode ? <ExplorationCatalog key={explorationBody} index={explorationIndex} failure={explorationFailed} locale={locale} active={explorationTarget}
            onRetry={() => { if (explorationId) startScene(); retryExplorationIndex(); }} onOpen={openExploration}
            linked={hoverRow} onHover={hoverFromList} />
          : systemMode ? <SystemCatalog layer={systemLayer} parts={systemParts} selected={systemPart} query={systemQuery} locale={locale}
            ready={ready && !error} onQuery={setSystemQuery} onSelect={chooseSystemPart} />
          : skeleton ? <SkeletonPanel copy={body} locale={locale} reference={bodyReference} bones={bones} query={boneQuery}
          region={boneRegion} selected={bone} isolated={boneIsolated} ready={ready && !error}
          onQuery={setBoneQuery} onRegion={setBoneRegion} onSelect={chooseBone} onClear={clearBone}
          onIsolate={() => setBoneIsolated((value) => !value)} />
          : !morphology && <>
            <div className="panel-heading"><span>{t.libraryKicker}</span><strong>{t.libraryTitle}</strong></div>
            <button type="button" className="atlas-open-entry" onClick={() => { changeBodyMode("exploration"); setLeftOpen(leftOpen); }}>{atlasText.browse}<span aria-hidden="true">→</span></button>
            <Link className="atlas-lab-entry" href={`/cerveau?lang=${locale}`} prefetch={false}>{brainNavName[locale]} <span aria-hidden="true">↗</span></Link>
            <label className="search-field"><span className="sr-only">{t.search}</span><input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder={t.search} /></label>
            <div className="system-tabs">{systems.map((item) => <button key={item.key} aria-pressed={system === item.key} onClick={() => setSystem(item.key)}>{item.label[locale]}</button>)}</div>
            <ul className="structure-list">{filtered.map((item) => <li key={item.key}><button className={selected === item.key ? "active" : ""} aria-pressed={selected === item.key} onClick={() => select(item.key)}><span style={{ background: item.color }} /><span>{item.name[locale]}<small>{item.latin} · {item.fma}</small></span></button></li>)}</ul>
            <p className="scope-note-static">{atlasCoverage[locale]}</p>
          </>}
      </aside>

      <section id="viewer" className="viewer-stage">
        <div className="viewer-title"><div>
          <div className="viewer-kicker"><b className="plate-tag" aria-hidden="true">Pl. {plateNumbers[organ ? 0 : plateModes.indexOf(bodyMode)]}</b><span>{explorationMode ? bodySource : systemMode ? body.fullBody : cellMode ? (cell ? cells.scale : cells.location) : personalBody ? `${body[bodyReference]} · ${bodySource}` : organ ? contextText.detail : detached ? inspection.detached : isolated ? inspection.isolated : body.fullBody}</span></div>
          <h1 key={detailsSelection}>{explorationMode ? explorationTitle : systemMode ? systemText[systemLayer] : cellMode ? (cell ? cells.samples[cell].name : cells.title) : personalBody ? bodyName : focused ? current?.name[locale] : t.anatomy}
            {!personalBody && !cellMode && !systemMode && !explorationMode && <> <i>· {focused ? current?.latin : "FMA20394"}</i></>}</h1>
        </div><div className={`scene-status ${visibleError ? "error" : ready ? "ready" : "loading"}`}><span />{visibleError ? body.failed : ready ? (cell ? cells.ready : body.ready) : body.loading}</div></div>
        <div className="viewer-strip">
          {!organ && <BodyViewSwitcher mode={bodyMode} reference={bodyReference} copy={body} onMode={changeBodyMode} onReference={changeBodyReference} />}
          {explorationMode && <ExplorationBodyPicker body={explorationBody} locale={locale} onChange={changeExplorationBody} />}
          {explorationMode && <button type="button" className="atlas-mobile-entry atlas-bones-toggle" aria-controls="structure-library" aria-expanded={leftOpen}
            onClick={() => { setLeftOpen((v) => !v); setRightOpen(false); }}>{atlasText.browse}</button>}
          {systemMode && <SystemLayerPicker layer={systemLayer} locale={locale} onChange={changeSystemLayer} />}
          {!organ && !personalBody && !cellMode && !systemMode && !explorationMode && <button className="atlas-bones-toggle" type="button" aria-pressed={atlasBones} onClick={() => {
            setOverlayStatus("loading");
            setAtlasBones((value) => !value);
          }}>{body.overlay}</button>}
          {cellMode && <select className="body-reference-select cell-view-select" aria-label={cells.choose} value={cell ?? ""}
            onChange={(event) => {
              const sample = cellIds.find((id) => id === event.target.value);
              openCell(sample ?? null);
            }}>
            <option value="">{cells.location}</option>
            {cellIds.map((id) => <option key={id} value={id}>{cells.samples[id].region} · {cells.samples[id].name}</option>)}
          </select>}
          {organ && <div className="specimen-strip"><span><strong>{detail?.meshes ?? "—"}</strong> meshes</span><span><strong>{detail?.triangles.toLocaleString(locale) ?? "—"}</strong> triangles</span><span className="display-note">{t.provenance}</span></div>}
          {morphology && <span className="body-measurements">{profile.age} {body.years} · {profile.heightCm} cm{massFit && <> · ≈ {massFit.massKg.toLocaleString(locale, { maximumFractionDigits: 1 })} kg</>}</span>}
        </div>
        <div className="viewer-canvas" ref={viewerCanvas} data-viewer-theme={viewerTheme} onPointerDown={() => { restingMouse.current = null; dismissHints(); }} onWheel={dismissHints}
          onPointerLeave={() => { restingMouse.current = null; }} onPointerMove={(event) => {
            restingMouse.current = restingPointer(event);
            const tip = hoverTip.current;
            if (!tip) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            tip.style.translate = `${event.clientX - bounds.left + 14}px ${event.clientY - bounds.top + 18}px`;
          }} data-scene-state={visibleError ? "error" : ready ? "ready" : "loading"}
          data-visible-meshes={ready && explorationMode && explorationModel ? explorationVisible.length
            : (skeleton && boneIsolated && bone || systemMode && systemIsolated && systemPart) && ready ? 1 : detail?.meshes ?? 0}
          data-brain-state={organ || personalBody || cell || systemMode || explorationMode ? undefined : brainState}
          data-view-mode={organ ? undefined : bodyMode} data-reference={personalBody ? bodyReference : undefined}
          data-cell-id={cell ?? undefined}
          data-system-layer={systemMode ? systemLayer : undefined} data-system-part={systemMode ? systemPart ?? "" : undefined}
          data-exploration-id={explorationMode ? explorationId ?? "body" : undefined} data-exploration-part={explorationMode ? explorationPart ?? "" : undefined}
          data-exploration-body={explorationMode ? explorationBody : undefined}
          data-exploration-framing={explorationMode ? explorationIsolated ? "isolated" : explorationZoomed ? "region" : "body" : undefined}
          data-circulation={circulation ? flow.circuit : undefined}
          data-bone-id={skeleton ? bone ?? "" : undefined} data-profile-height={morphology ? profile.heightCm : undefined}
          data-skeletal-overlay={!organ && !personalBody && !cellMode && !systemMode && !explorationMode && atlasBones ? overlayStatus : undefined}>
          <ChamberLight />
          <CameraDial front={t.front} back={t.back} markers={!cellMode} />
          <span className="scan-line" aria-hidden="true" />
          <SceneErrorBoundary key={`${sceneKey}-${organ ?? "body"}`} onError={handleSceneError}>
            {heartMode
              ? <HeartScene onReady={handleReady} resetRequest={resetRequest} playing={playing} speed={speed}
                  selectedPart={heartPart} isolatePart={isolatePart} onSelectPart={selectPart} annotationOverlay={annotationOverlay} />
              : contextOrgan ? <OrganScene organ={contextOrgan} selectedPart={contextPart} isolatePart={isolatePart}
                  resetRequest={resetRequest} annotationOverlay={annotationOverlay} onSelectPart={selectContextPart} onReady={handleReady} />
              : <BodyScene selected={cellMode || explorationMode ? null : selected} isolated={isolated} transparent={!cellMode && !explorationMode && transparent && !brainUnavailable} detached={detached}
                  annotationOverlay={annotationOverlay} resetRequest={resetRequest} viewRequest={viewRequest} onSelect={selectFromBody}
                  onReady={handleReady} onError={handleSceneError} showAtlasBones={!cellMode && !explorationMode && atlasBones} overlayAttempt={overlayAttempt}
                  explorationPending={explorationMode} exploration={explorationMode && explorationModel && explorationIndex && explorationEnvelope ? {
                    cameraBridge: atlasCamera, id: explorationTarget, visible: explorationVisible, parts: explorationIndex.meshes, envelope: explorationEnvelope,
                    selected: explorationPart, isolated: explorationIsolated, outline: explorationOutline, zoomed: explorationZoomed,
                    reset: resetRequest, view: viewRequest, annotation: annotationOverlay, onSelect: pickInAtlas, onReady: handleReady,
                    hovered: hoverMeshes, hoverFocus: atlasHover?.source === "list", onHover: hoverFromScene, pointer: restingMouse,
                  } : undefined}
                  cell={cell ?? undefined} cellNavigation={cellMode && !cell ? { overlays: cellOverlays, open: openCell } : undefined}
                  systemView={systemMode ? { layer: systemLayer, selected: systemPart, isolated: systemIsolated, skin: systemSkin, flow,
                    reset: resetRequest, view: viewRequest, annotation: annotationOverlay, onSelect: chooseSystemPart, onReady: handleReady } : undefined}
                  onOverlayStatus={setOverlayStatus} representation={bodyMode === "skeleton" || bodyMode === "morphology" ? {
                    mode: bodyMode, reference: bodyReference, selected: bone, isolated: boneIsolated, profile,
                    reset: resetRequest, view: viewRequest, annotation: annotationOverlay, onSelect: chooseBone, onReady: handleReady, onFit: setMassFit,
                  } : null} />}
          </SceneErrorBoundary>
          <div className="hover-tip" ref={hoverTip} aria-hidden="true" data-visible={(explorationMode && hoverName && ready) || undefined}>{hoverName}</div>
          {!ready && !visibleError && <div className="loading-card" role="status"><span className="loading-orbit" /><strong>{waitingForIndex ? atlasText.loading : inspection.loading}</strong><p>{bodySource}</p></div>}
          {visibleError && <div className="error-card" role="alert">{visibleError !== body.failed && <span>{body.failed}</span>}<strong>{visibleError}</strong><button onClick={retry}>{body.retry}</button></div>}
          {cellMode && !cell && ready && !error && cellIds.map((id) =>
            <div className={`scene-annotation cell-landmark cell-swatch-${id}`} ref={cellOverlays[id]} key={id}>
              <span className="annotation-line" aria-hidden="true" />
              <span className="annotation-anchor" aria-hidden="true" />
              <button type="button" className="anatomy-label cell-marker" data-cell-site={id} onClick={() => openCell(id)}>{cells.samples[id].name}</button>
            </div>)}
          {ready && !error && annotations && annotationName && <div key={annotationKey} className="scene-annotation" ref={annotationOverlay}>
            <span className="annotation-line" aria-hidden="true" />
            <span className="annotation-anchor" aria-hidden="true" />
            <button className="anatomy-label" title={inspection.annotation} onClick={() => {
              setLeftOpen(false);
              showDetails(true);
            }}>{annotationName}{annotationId && <small>{annotationId}</small>}</button>
          </div>}
          {heartMode && playing && <div className="flow-overlay"><i style={{ animationDuration: `${2 / speed}s` }} /><i style={{ animationDuration: `${2 / speed}s` }} /><i style={{ animationDuration: `${2 / speed}s` }} /><span>{inspection.flow}</span></div>}
          <div className="camera-tools">
            {!organ && !cell && <FacingSwitch front={t.front} back={t.back} disabled={!ready || Boolean(error)}
              onView={(side) => setViewRequest({ side, nonce: Date.now() })} />}
            <RecenterButton label={t.reset} disabled={!ready || Boolean(error)} onClick={recenter} />
            <ViewerThemeToggle locale={locale} />
          </div>
          {circulation && detailsButton}
          {!organ && !personalBody && !cellMode && !systemMode && !explorationMode && atlasBones && overlayStatus !== "ready" &&
            <div className="atlas-bones-status" role={overlayStatus === "error" ? "alert" : "status"}>
              {overlayStatus === "loading" ? body.overlayLoad : <>{body.overlayError} <button type="button" onClick={retryOverlay}>{body.retry}</button></>}
            </div>}
          {organ && ready && !error && <div className="part-tools">
            <label>
              <span className="sr-only">{inspection.part}</span>
              <select value={activePart ?? ""} onChange={(event) => {
                const id = event.target.value;
                if (heartMode) selectPart(id || null);
                else selectContextPart(contextIds.find((item) => item === id) ?? null);
              }}>
                <option value="">{heartMode ? inspection.wholeHeart : contextText.overview}</option>
                {heartMode ? <>
                  <optgroup label={inspection.concepts}>
                    {heartConcepts.map((id) => <option key={id} value={id}>{heartPartName(id, locale)}</option>)}
                  </optgroup>
                  <optgroup label={inspection.elements}>
                    {heartElements.map((id) => <option key={id} value={id}>{id}</option>)}
                  </optgroup>
                </> : <>
                  <optgroup label={contextText.whole}>
                    <option value={contextIds[0]}>{current?.name[locale]}</option>
                  </optgroup>
                  <optgroup label={contextText.related}>
                    {contextIds.slice(1).map((id) => <option key={id} value={id}>{relatedPartName(id, locale)}</option>)}
                  </optgroup>
                </>}
              </select>
            </label>
            {activePart && <button aria-pressed={isolatePart} onClick={() => setIsolatePart((value) => !value)}>
              {isolatePart ? inspection.context : inspection.isolate}
            </button>}
          </div>}
          {!circulation && <div className={`viewer-tools ${hidingHints ? "hints-done" : ""}`} aria-hidden={hidingHints || undefined}><span><b>{t.rotate}</b> {t.rotateHint}</span><span><b>{t.zoom}</b> {t.zoomHint}</span></div>}
          {heartMode && <div className="heart-player"><button disabled={!ready || Boolean(error)} onClick={() => setPlaying((v) => !v)}>{playing ? t.pause : t.play}</button><label>{t.speed} <input type="range" min="0.5" max="2" step="0.25" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} /></label></div>}
        </div>
        {circulation && <CirculationPlayer flow={flow} locale={locale} enabled={ready && !error && !systemIsolated} onChange={setFlow} />}
      </section>

      <aside id="structure-details" aria-labelledby="structure-heading" className={`right-panel ${rightOpen ? "panel-open" : ""}`}>
        <button className="panel-close" aria-label={t.closeDetails} onClick={() => {
          setRightOpen(false);
          detailsTrigger.current?.focus();
        }}><Icon name="close" /></button>
        <div className="details-content" ref={detailsContent}>
        {explorationMode && explorationIndex && <SceneFiles key={explorationBody} locale={locale} index={explorationIndex}
          camera={atlasCamera} ready={ready && !error} resolve={resolve}
          state={{ body: explorationBody, target: explorationId, selected: explorationPart, visible: explorationVisible,
            isolated: explorationIsolated, outline: explorationOutline, zoomed: explorationZoomed }}
          restore={scene => {
            remember(scene.body, scene.index);
            changeExplorationBody(scene.body);
            setAtlasTarget(scene.target ? [scene.target] : []);
            setExplorationHistory(scene.target ? [scene.target] : []);
            setExplorationPart(scene.selected);
            setExplorationOutline(scene.outline);
            setExplorationZoomed(scene.zoomed);
            setExplorationIsolated(scene.isolated);
            setViewRequest(null);
            atlasCamera.current.pending = scene.pose;
            recenter();
            setRightOpen(false);
            detailsTrigger.current?.focus();
          }} />}
        {cellMode ? <CellDetails id={cell} copy={cells} locale={locale} onReturn={() => openCell(null)} />
          : explorationMode ? <ExplorationDetails index={explorationIndex} body={explorationBody} target={explorationId} entry={explorationModel ?? undefined} selected={explorationPart}
            title={explorationTitle} back={parentName} locale={locale} isolated={explorationIsolated} outline={explorationOutline} zoomed={explorationZoomed} ready={ready && !error}
            onHome={() => { setAtlasTarget([]); setRightOpen(false); }} onBack={() => setAtlasTarget(explorationHistory.slice(0, -1))}
            onOpen={(id) => openExploration(id, true)} onSelect={chooseExplorationPart} onIsolate={() => {
              setExplorationIsolated((value) => !value);
              setExplorationZoomed(false);
            }} onZoom={() => setExplorationZoomed((value) => !value)} onOutline={() => setExplorationOutline((value) => !value)}
            linked={hoverRow} onHover={hoverFromList} />
          : systemMode ? <SystemDetails layer={systemLayer} part={activeSystemPart} locale={locale} isolated={systemIsolated} skin={systemSkin}
            ready={ready && !error} onClear={clearSystemPart} onSkin={() => setSystemSkin((v) => !v)} onIsolate={() => {
              setSystemIsolated((v) => !v);
              setFlow((value) => ({ ...value, running: false }));
            }} exploreLabel={atlasText.explore} onExplore={(id) => openExploration(id, false, "bodyparts")} /> : personalBody ? <>
          {morphology && <BodyProfileForm key={bodyReference} copy={body} locale={locale} reference={bodyReference} profile={profile}
            fit={massFit} onApply={applyProfile} />}
          <BodyReferenceDetails skeleton={skeleton} reference={bodyReference} name={bodyName} selected={bone} copy={body} />
        </> : <>
        {current ? <>
          <div className="structure-card">
            <span className="section-kicker">{t.selected}</span>
            <h2 id="structure-heading" tabIndex={-1} aria-live="polite">{activePartName ?? current.name[locale]}</h2>
            <p className="latin-name">{activePart && activePart !== current.fma ? current.name[locale] : current.latin}</p>
            <span className="review-chip">{t.provenance}</span>
          </div>
          <div className="info-block">
            {(!activePart || activePart === current.fma) && <p>{current.summary[locale]}</p>}
            {contextOrgan && (!activePart || activePart === current.fma) && <p>{inspection.singleMesh}</p>}
            <dl>
              <div><dt>{t.identifier}</dt><dd>{activePart ?? current.fma}</dd></div>
              {activeMeshCount !== null && <div><dt>{inspection.count}</dt><dd>{activeMeshCount}</dd></div>}
              <div><dt>{t.sourceLabel}</dt><dd>BodyParts3D 4.0</dd></div>
            </dl>
          </div>
          <div className="action-grid">
            {!organ && selected !== "body" && <>
              <button aria-pressed={isolated} disabled={brainUnavailable} className={isolated ? "active" : ""} onClick={() => setIsolated((value) => !value)}>{t.isolate}</button>
              <button aria-pressed={transparent} disabled={isolated || brainUnavailable} className={transparent && !isolated ? "active" : ""} onClick={() => setTransparent((value) => !value)}>{t.transparent}</button>
              <button aria-pressed={detached} disabled={brainUnavailable} className={detached ? "active" : ""} onClick={() => setDetached((value) => !value)}>{detached ? t.restore : t.detach}</button>
            </>}
            <button aria-pressed={annotations} className={annotations ? "active" : ""} onClick={() => setAnnotations((value) => !value)}>{t.annotations}</button>
          </div>
          {!organ && selected === "heart" && <button className="primary-action" onClick={() => switchScene("heart")}>{t.inspect}</button>}
          {selected === "heart" && <button className="cell-shortcut" onClick={openCirculation}>{systemText.openFlow}</button>}
          {brainSelected && <>
            {brainState === "loading" && <p className="scope-note-static" role="status">{brainText.loading}</p>}
            {brainState === "error" && <div className="body-brain-error">
              <p role="alert">{brainText.failure}</p><button className="primary-action" onClick={retry}>{brainText.retry}</button>
            </div>}
            <Link className="primary-action" href={`/cerveau?lang=${locale}`} prefetch={false}>{brainText.explore}</Link>
          </>}
          {!organ && selected && hasOrganContext(selected) && <button className="primary-action" onClick={() => switchScene(selected)}>{contextText.explore}</button>}
          {relatedCell && <button type="button" className="cell-shortcut" onClick={() => openCell(relatedCell)}>{cells.explore}</button>}
        </> : <div className="empty-selection">{t.select}</div>}
        <div className="provenance-card">
          <span className="section-kicker">Provenance</span><p>BodyParts3D, © The Database Center for Life Science licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC Attribution 4.0 International</a>.</p>
          <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">{t.officialSource}</a>
          {!organ && atlasBones && <><p>{body.overlayNote}</p><a href="/assets/anatomy/bodyparts3d-skeletal-overlay.manifest.json">{body.geometry} ↗</a></>}
        </div>
        </>}
        <div className="provenance-card"><SourceLink locale={locale} /></div>
        </div>
      </aside>
      {!circulation && detailsButton}
    </div>

    {learning && <LearningDialog key={learning} mode={learning} locale={locale} onClose={closeLearning} />}
  </main>;
}
