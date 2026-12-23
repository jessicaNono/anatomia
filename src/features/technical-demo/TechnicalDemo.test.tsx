import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { readFile } from "node:fs/promises";
import { useEffect, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BodyAtlasModelProps } from "../body-atlas/BodyAtlasScene";
import type { OverlayStatus } from "../body-atlas/AtlasSkeletonOverlay";
import type { ExplorationSceneProps } from "../body-atlas/ExplorationScene";
import type { SystemSceneProps } from "../body-systems/SystemScene";
import type { CellId } from "../cell-atlas/cellCatalog";
import { heartElements } from "./heartParts";

let sceneMode: "ready" | "error" = "ready";

function ReadyScene({
  onReady,
  resetRequest,
  onSelect,
  onSelectPart,
  selectedPart,
  isolatePart,
  organ,
  representation,
  showAtlasBones,
  onOverlayStatus,
  cell,
  cellNavigation,
  systemView,
  exploration,
  explorationPending,
}: {
  onReady(detail: { meshes: number; triangles: number; brainState: "ready" }): void;
  resetRequest: number;
  onSelect?: (key: "brain") => void;
  onSelectPart?: (key: string) => void;
  selectedPart?: string | null;
  isolatePart?: boolean;
  organ?: string;
  representation?: BodyAtlasModelProps | null;
  showAtlasBones?: boolean;
  onOverlayStatus?: (status: OverlayStatus) => void;
  cell?: CellId;
  cellNavigation?: { open(id: CellId): void };
  systemView?: SystemSceneProps;
  exploration?: ExplorationSceneProps;
  explorationPending?: boolean;
}) {
  if (sceneMode === "error" && !explorationPending) throw new Error("GLB test failure");

  const meshes = cell || representation?.mode === "morphology" ? 1 :
    representation?.mode === "skeleton" ? representation.reference === "male" ? 142 : 143 : 83;
  const cellOverview = Boolean(cellNavigation);
  useEffect(() => {
    if (!systemView && !explorationPending) onReady({ meshes, triangles: 102_802, brainState: "ready" });
  }, [cell, cellOverview, explorationPending, meshes, onReady, systemView]);
  const atlasId = exploration?.id;
  const atlasReady = exploration?.onReady;
  const atlasMeshes = exploration?.visible.length;
  useEffect(() => {
    if (atlasId && atlasMeshes) atlasReady?.({ meshes: atlasMeshes, triangles: 1200 });
  }, [atlasId, atlasMeshes, atlasReady]);
  const layer = systemView?.layer;
  const systemReady = systemView?.onReady;
  useEffect(() => {
    if (!layer) return;
    const part = layer === "muscles" ? { id: "FJ3131", fma: "FMA13295", name: "diaphragm", layer }
      : { id: "FJ3413", fma: "FMA3736", name: "ascending aorta", layer: "arteries" as const };
    systemReady?.({ meshes: 28, triangles: 15_024, systemParts: [part] });
  }, [layer, systemReady]);
  useEffect(() => {
    if (showAtlasBones) onOverlayStatus?.("ready");
  }, [onOverlayStatus, showAtlasBones]);
  return <canvas aria-label="Rendu anatomique WebGL" data-reset-request={resetRequest}
    data-part={selectedPart ?? ""} data-isolated={isolatePart} data-organ={organ}
    data-profile-age={representation?.profile.age} data-profile-weight={representation?.profile.weightKg}
    data-exploration-envelope={exploration?.envelope.asset} data-exploration-outline={exploration?.outline && !exploration?.isolated}
    data-flow-running={systemView?.flow.running} data-flow-speed={systemView?.flow.speed} data-flow-reset={systemView?.flow.reset}
    onClick={() => cellNavigation ? cellNavigation.open("cardiomyocyte") :
      representation?.mode === "skeleton" ? representation.onSelect("FEMUR_LEFT") :
      onSelectPart ? onSelectPart(heartElements[0]) : onSelect?.("brain")} />;
}

vi.mock("next/dynamic", () => ({ default: () => ReadyScene }));
vi.mock("./BodyScene", () => ({ clearBodyModel: vi.fn() }));

function renderOriginalBody(element: ReactElement) {
  const result = render(element);
  fireEvent.click(screen.getByRole("button", { name: "Organes" }));
  return result;
}

describe("anatomical MVP", () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  beforeEach(() => {
    vi.clearAllMocks();
    sceneMode = "ready";
  });

  it("changes the reference body, available organs and in-place isolation in the same canvas", async () => {
    const [male, female] = await Promise.all(["male", "female"].map((sex) => readFile(`public/assets/anatomy/visible-human/${sex}-v1.10.json`, "utf8")));
    vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(url.includes("/female-") ? female : male)));
    const { TechnicalDemo } = await import("./TechnicalDemo");
    const { container } = render(<TechnicalDemo />);
    const viewer = container.querySelector(".viewer-canvas");
    const canvas = screen.getByLabelText("Rendu anatomique WebGL");
    const library = within(document.getElementById("structure-library")!);
    const details = within(document.getElementById("structure-details")!);
    await library.findByRole("button", { name: /^Prostate / });
    expect(viewer).toHaveAttribute("data-exploration-body", "male");
    expect(canvas).toHaveAttribute("data-exploration-envelope", "/assets/anatomy/visible-human/male-skin-v1.10.glb");
    expect(library.queryByRole("button", { name: /^Utérus / })).not.toBeInTheDocument();

    const reference = screen.getByRole("combobox", { name: "Corps de référence" });
    fireEvent.change(reference, { target: { value: "female" } });
    fireEvent.click(await library.findByRole("button", { name: /^Utérus / }));
    expect(viewer).toHaveAttribute("data-exploration-body", "female");
    expect(viewer).toHaveAttribute("data-exploration-id", "united-female/VH_F_uterus");
    expect(viewer).toHaveAttribute("data-exploration-framing", "body");
    expect(canvas).toHaveAttribute("data-exploration-envelope", "/assets/anatomy/visible-human/female-skin-v1.10.glb");
    expect(canvas).toHaveAttribute("data-exploration-outline", "true");
    expect(library.queryByRole("button", { name: /^Prostate / })).not.toBeInTheDocument();

    fireEvent.click(details.getByRole("button", { name: "Agrandir la région" }));
    expect(viewer).toHaveAttribute("data-exploration-framing", "region");
    expect(canvas).toHaveAttribute("data-exploration-outline", "true");
    fireEvent.click(details.getByRole("button", { name: "Isoler" }));
    expect(viewer).toHaveAttribute("data-exploration-framing", "isolated");
    expect(canvas).toHaveAttribute("data-exploration-outline", "false");
    fireEvent.click(details.getByRole("button", { name: "Remettre dans le corps" }));
    expect(viewer).toHaveAttribute("data-exploration-framing", "body");

    fireEvent.change(reference, { target: { value: "male" } });
    expect(viewer).toHaveAttribute("data-exploration-id", "body");
    expect(library.getByRole("button", { name: /^Prostate / })).toBeVisible();
    expect(screen.getByLabelText("Rendu anatomique WebGL")).toBe(canvas);
  });

  it("reaches READY with a visible mesh count", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    const { container } = renderOriginalBody(<TechnicalDemo />);

    await waitFor(() => {
      const viewer = container.querySelector("[data-scene-state='ready']");
      expect(viewer).toHaveAttribute("data-visible-meshes", "83");
    });

    expect(screen.getByText("Modèle prêt")).toBeInTheDocument();
    expect(screen.getByLabelText("Rendu anatomique WebGL")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /Recentrer/ }));
    expect(screen.getByLabelText("Rendu anatomique WebGL")).toHaveAttribute("data-reset-request", "1");
  });

  it("adds the skeletal overlay and two selectable skeletons to the home viewer", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    const { container } = renderOriginalBody(<TechnicalDemo />);
    const canvas = screen.getByLabelText("Rendu anatomique WebGL");
    const stage = container.querySelector(".viewer-canvas");
    const checkbox = screen.getByRole("button", { name: "Os dans le corps" });
    fireEvent.click(checkbox);
    expect(checkbox).toHaveAttribute("aria-pressed", "true");
    expect(stage).toHaveAttribute("data-skeletal-overlay", "ready");

    fireEvent.click(screen.getByRole("button", { name: /^Squelette$/ }));
    expect(stage).toHaveAttribute("data-visible-meshes", "142");
    const body = screen.getByRole("combobox", { name: "Corps de référence" });
    fireEvent.change(body, { target: { value: "female" } });
    expect(stage).toHaveAttribute("data-reference", "female");
    expect(stage).toHaveAttribute("data-visible-meshes", "143");
    fireEvent.change(screen.getByRole("searchbox", { name: "Rechercher un os" }), { target: { value: "L6" } });
    expect(screen.getByRole("button", { name: "Vertèbre L6" })).toBeVisible();
    fireEvent.click(canvas);
    expect(stage).toHaveAttribute("data-bone-id", "FEMUR_LEFT");
    expect(screen.getByRole("button", { name: "Fémur · côté gauche" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Isoler" }));
    expect(stage).toHaveAttribute("data-visible-meshes", "1");
    fireEvent.click(screen.getByRole("button", { name: "Retour au corps" }));
    expect(stage).toHaveAttribute("data-view-mode", "organs");
    expect(screen.getByLabelText("Rendu anatomique WebGL")).toBe(canvas);
  });

  it("explores the blood circuits and isolates a muscle on the existing body canvas", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    const { container } = renderOriginalBody(<TechnicalDemo />);
    const canvas = screen.getByLabelText("Rendu anatomique WebGL");
    const stage = container.querySelector(".viewer-canvas");

    fireEvent.click(screen.getByRole("button", { name: "Voir la circulation du sang" }));
    expect(stage).toHaveAttribute("data-view-mode", "systems");
    expect(stage).toHaveAttribute("data-scene-state", "ready");
    expect(stage).toHaveAttribute("data-system-layer", "flow");
    fireEvent.click(screen.getByRole("button", { name: "Animer le sang" }));
    expect(canvas).toHaveAttribute("data-flow-running", "true");
    fireEvent.change(screen.getByRole("combobox", { name: "Circuit sanguin" }), { target: { value: "pulmonary" } });
    expect(stage).toHaveAttribute("data-circulation", "pulmonary");
    fireEvent.change(screen.getByRole("combobox", { name: "Vitesse d’animation" }), { target: { value: "0.5" } });
    expect(canvas).toHaveAttribute("data-flow-speed", "0.5");
    fireEvent.click(screen.getByRole("button", { name: "Mettre en pause" }));
    expect(canvas).toHaveAttribute("data-flow-running", "false");
    fireEvent.click(screen.getByRole("button", { name: "Reprendre au début" }));
    expect(canvas).toHaveAttribute("data-flow-reset", "1");

    fireEvent.change(screen.getByRole("combobox", { name: "Couche anatomique" }), { target: { value: "muscles" } });
    fireEvent.change(screen.getByRole("searchbox", { name: "Rechercher une structure" }), { target: { value: "FMA13295" } });
    fireEvent.click(screen.getByRole("button", { name: /^Diaphragme/ }));
    expect(stage).toHaveAttribute("data-system-part", "FJ3131");
    fireEvent.click(screen.getByRole("button", { name: "Isoler" }));
    expect(stage).toHaveAttribute("data-visible-meshes", "1");
    fireEvent.click(screen.getByRole("button", { name: "Rétablir le contexte" }));
    expect(stage).toHaveAttribute("data-visible-meshes", "28");
    fireEvent.click(screen.getByRole("button", { name: "Retour au corps" }));
    expect(stage).toHaveAttribute("data-view-mode", "organs");
    expect(screen.getByLabelText("Rendu anatomique WebGL")).toBe(canvas);
  });

  it("applies age, stature and weight to the home body and restores a reference-specific profile", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    const { container } = renderOriginalBody(<TechnicalDemo />);
    const canvas = screen.getByLabelText("Rendu anatomique WebGL");
    const reference = screen.getByRole("combobox", { name: "Corps de référence" });
    fireEvent.change(reference, { target: { value: "female" } });
    const stage = container.querySelector(".viewer-canvas");
    expect(stage).toHaveAttribute("data-view-mode", "morphology");
    const age = screen.getByRole("spinbutton", { name: /Âge/ });
    fireEvent.change(age, { target: { value: "52" } });
    fireEvent.change(screen.getByRole("spinbutton", { name: /Taille/ }), { target: { value: "180" } });
    fireEvent.change(screen.getByRole("spinbutton", { name: /Poids/ }), { target: { value: "75" } });
    fireEvent.click(screen.getByRole("button", { name: "Appliquer" }));
    expect(stage).toHaveAttribute("data-profile-height", "180");
    expect(canvas).toHaveAttribute("data-profile-age", "52");
    expect(canvas).toHaveAttribute("data-profile-weight", "75");
    fireEvent.change(age, { target: { value: "17" } });
    fireEvent.click(screen.getByRole("button", { name: "Appliquer" }));
    expect(screen.getByRole("alert")).toHaveTextContent("valeurs entières");
    expect(canvas).toHaveAttribute("data-profile-age", "52");
    fireEvent.change(reference, { target: { value: "male" } });
    expect(stage).toHaveAttribute("data-profile-height", "178");
    fireEvent.change(reference, { target: { value: "female" } });
    expect(stage).toHaveAttribute("data-profile-height", "180");
    expect(screen.getByLabelText("Rendu anatomique WebGL")).toBe(canvas);
  });

  it("navigates from the body to each cell sample and back in the same viewer", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    const { container } = renderOriginalBody(<TechnicalDemo />);
    const canvas = screen.getByLabelText("Rendu anatomique WebGL");
    const stage = container.querySelector(".viewer-canvas");

    fireEvent.click(screen.getByRole("button", { name: "Cellules" }));
    expect(stage).toHaveAttribute("data-view-mode", "cells");
    fireEvent.click(canvas);
    expect(stage).toHaveAttribute("data-cell-id", "cardiomyocyte");
    expect(stage).toHaveAttribute("data-scene-state", "ready");
    expect(screen.getByRole("heading", { name: "Cardiomyocyte", level: 1 })).toBeVisible();
    expect(screen.getByText("Muscle du ventricule gauche")).toBeVisible();

    fireEvent.change(screen.getByRole("combobox", { name: "Choisir un échantillon cellulaire" }),
      { target: { value: "pyramidal-neuron" } });
    expect(stage).toHaveAttribute("data-cell-id", "pyramidal-neuron");
    expect(stage).toHaveAttribute("data-scene-state", "ready");
    expect(screen.getByRole("heading", { name: "Neurone pyramidal", level: 1 })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Retour au corps" }));
    expect(stage).toHaveAttribute("data-view-mode", "cells");
    expect(stage).not.toHaveAttribute("data-cell-id");
    fireEvent.click(screen.getByRole("button", { name: "Organes" }));
    expect(stage).toHaveAttribute("data-view-mode", "organs");
    fireEvent.click(screen.getByRole("button", { name: "Explorer les cellules" }));
    expect(stage).toHaveAttribute("data-cell-id", "cardiomyocyte");
    expect(screen.getByLabelText("Rendu anatomique WebGL")).toBe(canvas);
  });

  it("supports search, locale switching and the ten-question quiz", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    renderOriginalBody(<TechnicalDemo />);
    fireEvent.change(screen.getByPlaceholderText("Rechercher une structure"), { target: { value: "rein gauche" } });
    expect(screen.getByRole("button", { name: /Rein gauche/ })).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Langue"), { target: { value: "de" } });
    expect(screen.getByPlaceholderText("Struktur suchen")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Quiz" }));
    expect(screen.getByText("Frage 1 / 10")).toBeInTheDocument();
  });

  it("keeps the selected structure and visible controls in sync", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    renderOriginalBody(<TechnicalDemo />);

    fireEvent.click(screen.getByRole("button", { name: /Estomac Gaster/ }));
    expect(screen.getByRole("heading", { name: "Estomac" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Explorer le cœur" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Cœur Cor · FMA7088/ }));
    fireEvent.click(screen.getByRole("button", { name: "Explorer le cœur" }));
    expect(screen.getByRole("button", { name: "Retour au corps" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Isoler" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retour au corps" }));
    expect(screen.getByRole("button", { name: "Isoler" })).toBeEnabled();
  });

  it("synchronizes cardiac selection, isolation, 3D clicks and recentering", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    renderOriginalBody(<TechnicalDemo />);
    fireEvent.click(screen.getByRole("button", { name: "Explorer le cœur" }));
    const chooser = screen.getByRole("combobox", { name: "Structure ou pièce à examiner" });
    const canvas = screen.getByLabelText("Rendu anatomique WebGL");
    expect(within(chooser).getAllByRole("option", { name: /^FJ\d+$/ })).toHaveLength(83);
    fireEvent.change(chooser, { target: { value: "FMA7235" } });
    expect(canvas).toHaveAttribute("data-part", "FMA7235");
    expect(screen.getByRole("heading", { name: "Valve mitrale" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Isoler la sélection" }));
    expect(canvas).toHaveAttribute("data-isolated", "true");
    fireEvent.click(screen.getByRole("button", { name: /Recentrer/ }));
    expect(chooser).toHaveValue("FMA7235");
    fireEvent.click(canvas);
    expect(chooser).toHaveValue(heartElements[0]);
    fireEvent.change(chooser, { target: { value: "" } });
    expect(canvas).toHaveAttribute("data-isolated", "false");
  });

  it("selects the brain in the atlas and from the body, with a matching route to the lab", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    renderOriginalBody(<TechnicalDemo />);
    fireEvent.click(screen.getByRole("button", { name: "Nerveux" }));
    fireEvent.click(screen.getByRole("button", { name: /Cerveau .* FMA50801/ }));
    expect(screen.getByRole("heading", { name: "Cerveau (encéphale)" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Explorer le cerveau" })).toHaveAttribute("href", "/cerveau?lang=fr");
    fireEvent.click(screen.getByRole("button", { name: "Isoler" }));
    expect(screen.getByRole("heading", { level: 1, name: /Cerveau/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Retour au corps" }));

    fireEvent.click(screen.getByRole("button", { name: "Cardiovasculaire" }));
    fireEvent.click(screen.getByLabelText("Rendu anatomique WebGL"));
    expect(screen.getByRole("button", { name: /Cerveau .* FMA50801/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.change(screen.getByLabelText("Langue"), { target: { value: "de" } });
    expect(screen.getByRole("link", { name: "Gehirn erkunden" })).toHaveAttribute("href", "/cerveau?lang=de");
  });

  it.each([
    [/Estomac Gaster/, "stomach", "FMA7206", "Duodénum"],
    [/Rein droit Ren dexter/, "right-kidney", "FMA14752", "Artère rénale droite"],
    [/Rein gauche Ren sinister/, "left-kidney", "FMA15572", "Uretère gauche"],
    [/Vessie Vesica/, "bladder", "FMA19667", "Urètre"],
  ] as const)("explores %s and restores the starting view", async (organName, organ, id, partName) => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    renderOriginalBody(<TechnicalDemo />);
    fireEvent.click(screen.getByRole("button", { name: organName }));
    fireEvent.click(screen.getByRole("button", { name: "Explorer en 3D" }));
    const canvas = screen.getByLabelText("Rendu anatomique WebGL");
    const chooser = screen.getByRole("combobox", { name: "Structure ou pièce à examiner" });
    expect(canvas).toHaveAttribute("data-organ", organ);
    expect(within(chooser).getByRole("group", { name: "Structures voisines" })).toBeInTheDocument();
    fireEvent.change(chooser, { target: { value: id } });
    expect(canvas).toHaveAttribute("data-part", id);
    expect(screen.getByRole("heading", { level: 2, name: partName })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Isoler la sélection" }));
    expect(canvas).toHaveAttribute("data-isolated", "true");
    fireEvent.click(screen.getByRole("button", { name: "Retour au corps" }));
    expect(screen.getByRole("heading", { level: 1, name: /Anatomie humaine/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retour au corps" })).not.toBeInTheDocument();
  });

  it("offers a return from a detached organ in the body scene", async () => {
    const { TechnicalDemo } = await import("./TechnicalDemo");
    renderOriginalBody(<TechnicalDemo />);
    fireEvent.click(screen.getByRole("button", { name: "Détacher" }));
    expect(screen.getByText("Organe détaché")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retour au corps" }));
    expect(screen.queryByText("Organe détaché")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Détacher" })).toHaveAttribute("aria-pressed", "false");
  });

  it("exposes a recoverable error instead of loading forever", async () => {
    sceneMode = "error";
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { TechnicalDemo } = await import("./TechnicalDemo");
    renderOriginalBody(<TechnicalDemo />);

    expect(await screen.findByRole("alert")).toHaveTextContent("GLB test failure");
    sceneMode = "ready";
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(await screen.findByText("Modèle prêt")).toBeInTheDocument();
    consoleError.mockRestore();
  });
});

