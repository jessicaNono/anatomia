import { useEffect, useState } from "react";
import { explorationCatalogueUrl, type ExplorationBody, type ExplorationIndex } from "./explorationCatalog";

async function catalogue(body: ExplorationBody, signal: AbortSignal) {
  const response = await fetch(explorationCatalogueUrl(body), { signal });
  if (!response.ok) throw new Error("Anatomy catalogue HTTP error");
  const value = await response.json() as ExplorationIndex;
  const validFrame = body === "bodyparts" ? Boolean(value.bodyparts?.count) : value.frame?.sex === body &&
    value.concepts?.[value.frame.overview] && value.meshes?.[value.frame.skin] && value.references?.[value.frame.reference];
  if (!value.meshes || !value.concepts || !value.references || !validFrame) throw new Error("Invalid anatomy catalogue");
  return value;
}

export function useExplorationIndex(active: boolean, body: ExplorationBody) {
  const [indices, setIndices] = useState<Partial<Record<ExplorationBody, ExplorationIndex>>>({});
  const [failures, setFailures] = useState<Partial<Record<ExplorationBody, boolean>>>({});
  const [attempt, setAttempt] = useState(0);
  const index = indices[body] ?? null;
  const failed = failures[body] ?? false;

  useEffect(() => {
    if (!active || index) return;
    const request = new AbortController();
    const fail = () => setFailures((current) => ({ ...current, [body]: true }));
    const deadline = window.setTimeout(() => { request.abort(); fail(); }, 20000);
    catalogue(body, request.signal).then(value => {
      if (!request.signal.aborted) {
        setFailures((current) => ({ ...current, [body]: false }));
        setIndices((current) => ({ ...current, [body]: value }));
      }
    }).catch(() => {
      if (!request.signal.aborted) fail();
    }).finally(() => window.clearTimeout(deadline));

    return () => { window.clearTimeout(deadline); request.abort(); };
  }, [active, attempt, body, index]);

  async function resolve(next: ExplorationBody) {
    return indices[next] ?? catalogue(next, AbortSignal.timeout(20000));
  }
  function remember(next: ExplorationBody, value: ExplorationIndex) {
    setFailures(current => ({ ...current, [next]: false }));
    setIndices(current => ({ ...current, [next]: value }));
  }
  return { index, failed, resolve, remember, retry: () => { setFailures((current) => ({ ...current, [body]: false })); setAttempt((value) => value + 1); } };
}
