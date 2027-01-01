import { useEffect, useRef, useState, type RefObject } from "react";
import type { Locale } from "../technical-demo/anatomyData";
import type { ExplorationBody, ExplorationIndex } from "./explorationCatalog";
import { decodeScene, encodeScene, type CameraBridge, type Pose, type SceneSelection } from "./replay";

const labels = {
  fr: [
    "Vue 3D · fichier local",
    "Enregistrer",
    "Ouvrir",
    "Fichier incompatible avec cet atlas.",
    "Attendez la fin du mouvement.",
    "Fichier enregistré.",
    "Vue chargée.",
  ],
  en: [
    "3D view · local file",
    "Save view",
    "Open view",
    "File incompatible with this atlas.",
    "Wait for the camera to settle.",
    "View saved.",
    "View loaded.",
  ],
  de: [
    "3D-Ansicht · lokale Datei",
    "Speichern",
    "Öffnen",
    "Datei passt nicht zu diesem Atlas.",
    "Kamerabewegung abwarten.",
    "Ansicht gespeichert.",
    "Ansicht geladen.",
  ],
};
export function SceneFiles({
  locale,
  camera,
  index,
  state,
  ready,
  resolve,
  restore,
}: {
  locale: Locale;
  camera: RefObject<CameraBridge>;
  index: ExplorationIndex;
  state: SceneSelection;
  ready: boolean;
  resolve(body: ExplorationBody): Promise<ExplorationIndex>;
  restore(s: SceneSelection & { pose: Pose; index: ExplorationIndex }): void;
}) {
  const copy = labels[locale];
  const input = useRef<HTMLInputElement>(null);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const [message, setMessage] = useState(0);
  const [busy, setBusy] = useState(false);

  async function save() {
    const pose = camera.current.capture?.();
    if (!pose) {
      setMessage(4);
      return;
    }
    setBusy(true);
    try {
      const file = await encodeScene(index, state, pose);
      const link = document.createElement("a");
      link.download = "anatomia-view.json";
      link.href = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: "application/json" }));
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      setMessage(5);
    } catch {
      setMessage(3);
    } finally {
      setBusy(false);
    }
  }
  async function open(file: File) {
    setBusy(true);
    try {
      if (file.size > 256000) throw Error("size");
      const scene = await decodeScene(await file.text(), resolve);
      if (alive.current) {
        restore(scene);
        setMessage(6);
      }
    } catch {
      setMessage(3);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="exploration-parts scene-files">
      <summary>{copy[0]}</summary>
      <div className="body-bone-actions">
        <button type="button" disabled={!ready || busy} onClick={save}>
          {copy[1]}
        </button>
        <button type="button" disabled={!ready || busy} onClick={() => input.current?.click()}>
          {copy[2]}
        </button>
      </div>
      <input
        hidden
        ref={input}
        type="file"
        accept=".json,application/json"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void open(file);
        }}
      />
      <span role="status">{message ? copy[message] : ""}</span>
    </details>
  );
}
