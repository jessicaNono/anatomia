// @vitest-environment node
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  explorationBodies,
  explorationCatalogueUrl,
  explorationEntry,
  visibleExplorationMeshes,
} from "./explorationCatalog";
import { encodeScene, decodeScene } from "./replay";

it.each(explorationBodies)("only restores a valid %s catalogue with exact visibility", async (body) => {
  const index = JSON.parse(readFileSync("public" + explorationCatalogueUrl(body), "utf8"));
  const target = index.frame?.overview ?? "FMA20394";
  const visible = visibleExplorationMeshes(
    explorationEntry(index, target)!,
    null,
    false,
    index.frame?.skin ?? "FJ2810",
  );
  const state = { body, target: null, selected: null, visible, isolated: false, outline: true, zoomed: false };
  const file = await encodeScene(index, state, { direction: [0, -1, 0], zoom: 0.4 });
  const read = (patch: object) => decodeScene(JSON.stringify({ ...file, ...patch }), async () => index);
  expect(await read({})).toMatchObject(state);
  for (const patch of [
    { target: "__proto__" },
    { catalogue: "other" },
    { asset: "https://example.org" },
    { pose: { direction: [1, 2, 3], zoom: 0 } },
    { visible: [] },
    { body: "elsewhere" },
    { selected: "unknown" },
  ]) {
    await expect(read(patch)).rejects.toThrow();
  }
});
