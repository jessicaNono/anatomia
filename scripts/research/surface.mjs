import { Triangle, Vector3 } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Weld position seams for topology only. Area and distance use the original triangles.
export function surface(input) {
  const mesh = input.clone();
  for (const name in mesh.attributes) if (name !== "position") mesh.deleteAttribute(name);
  const welded = mergeVertices(mesh, 1e-5);
  const parent = new Map(),
    edges = new Map(),
    faces = [];
  let area = 0;
  function root(i) {
    if (!parent.has(i)) parent.set(i, i);
    while (parent.get(i) !== i) {
      parent.set(i, parent.get(parent.get(i)));
      i = parent.get(i);
    }
    return i;
  }
  const point = (i) => new Vector3().fromBufferAttribute(input.attributes.position, input.index?.getX(i) ?? i);
  for (let i = 0; i < welded.index.count; i += 3) {
    const tri = new Triangle(point(i), point(i + 1), point(i + 2));
    const weight = tri.getArea();
    if (!(weight > 0)) continue;
    area += weight;
    faces.push({ tri, area });
    for (let j = 0; j < 3; j++) {
      const a = welded.index.getX(i + j),
        b = welded.index.getX(i + ((j + 1) % 3));
      parent.set(root(a), root(b));
      const key = Math.min(a, b) + "/" + Math.max(a, b);
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  if (!area || !Number.isFinite(area)) throw Error("No finite surface");
  return {
    faces,
    area,
    stats: {
      triangles: welded.index.count / 3,
      nondegenerate: faces.length,
      components: new Set([...parent.keys()].map(root)).size,
      openEdges: [...edges.values()].filter((n) => n === 1).length,
    },
  };
}

export function distances(from, to, seed, count) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const point = new Vector3(),
    nearest = new Vector3(),
    samples = [];
  for (let i = 0; i < count; i++) {
    const cut = random() * from.area;
    const { tri } = from.faces.find((f) => f.area > cut);
    const u = Math.sqrt(random()),
      v = random();
    point
      .copy(tri.a)
      .multiplyScalar(1 - u)
      .addScaledVector(tri.b, u * (1 - v))
      .addScaledVector(tri.c, u * v);
    let best = Infinity;
    for (const face of to.faces) {
      face.tri.closestPointToPoint(point, nearest);
      best = Math.min(best, point.distanceToSquared(nearest));
    }
    samples.push(Math.sqrt(best));
  }
  samples.sort((a, b) => a - b);
  return {
    medianMm: (samples[Math.floor((count - 1) / 2)] + samples[Math.floor(count / 2)]) / 2,
    p95Mm: samples[Math.ceil(count * 0.95) - 1],
  };
}
