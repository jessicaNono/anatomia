// @vitest-environment node
import { PlaneGeometry } from "three";
import { it, expect } from "vitest";
import { surface, distances } from "./surface.mjs";

it("measures a known normal displacement in mm", () => {
  const plane = new PlaneGeometry(4, 4);
  const a = surface(plane),
    b = surface(plane.clone().translate(0, 0, 2));
  expect(a.stats).toMatchObject({ components: 1, openEdges: 4 });
  expect(distances(a, a, 1, 100).p95Mm).toBeLessThan(1e-10);
  expect(distances(a, b, 1, 100).medianMm).toBeCloseTo(2);
  expect(distances(b, a, 2, 100).p95Mm).toBeCloseTo(2);
});
