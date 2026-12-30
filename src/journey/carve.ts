import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Solid = (x: number, y: number, z: number) => number;
type Box = [from: [number, number, number], to: [number, number, number]];

/** Turns a distance function into a mesh, with one corner in every cell the surface crosses. */
function carve(solid: Solid, [from, to]: Box, cell: number) {
  const [nx, ny, nz] = from.map((v, i) => Math.ceil((to[i] - v) / cell) + 1);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const field = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    field[at(i, j, k)] = solid(from[0] + i * cell, from[1] + j * cell, from[2] + k * cell);
  }
  const corner = new Int32Array(field.length).fill(-1);
  const points: number[] = [], normals: number[] = [], faces: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let count = 0, x = 0, y = 0, z = 0;
    const cross = (a: [number, number, number], b: [number, number, number]) => {
      const va = field[at(i + a[0], j + a[1], k + a[2])], vb = field[at(i + b[0], j + b[1], k + b[2])];
      if (va < 0 === vb < 0) return;
      const t = va / (va - vb);
      x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t;
      count++;
    };
    for (const u of [0, 1]) for (const v of [0, 1]) {
      cross([0, u, v], [1, u, v]);
      cross([u, 0, v], [u, 1, v]);
      cross([u, v, 0], [u, v, 1]);
    }
    if (!count) continue;
    const p = [from[0] + (i + x / count) * cell, from[1] + (j + y / count) * cell, from[2] + (k + z / count) * cell] as const;
    const e = cell * 0.5;
    const n = new THREE.Vector3(
      solid(p[0] + e, p[1], p[2]) - solid(p[0] - e, p[1], p[2]),
      solid(p[0], p[1] + e, p[2]) - solid(p[0], p[1] - e, p[2]),
      solid(p[0], p[1], p[2] + e) - solid(p[0], p[1], p[2] - e),
    ).normalize();
    corner[at(i, j, k)] = points.length / 3;
    points.push(...p);
    normals.push(n.x, n.y, n.z);
  }
  const quad = (inside: boolean, a: number, b: number, c: number, d: number) => {
    if (Math.min(a, b, c, d) < 0) return;
    faces.push(...(inside ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = field[at(i, j, k)] < 0;
    if (here !== field[at(i + 1, j, k)] < 0) quad(here, corner[at(i, j - 1, k - 1)], corner[at(i, j, k - 1)], corner[at(i, j, k)], corner[at(i, j - 1, k)]);
    if (here !== field[at(i, j + 1, k)] < 0) quad(here, corner[at(i - 1, j, k - 1)], corner[at(i - 1, j, k)], corner[at(i, j, k)], corner[at(i, j, k - 1)]);
    if (here !== field[at(i, j, k + 1)] < 0) quad(here, corner[at(i - 1, j - 1, k)], corner[at(i, j - 1, k)], corner[at(i, j, k)], corner[at(i - 1, j, k)]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  return geometry;
}

/** Joins two solids with a rounded seam. */
const melt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** A limb from a to b that changes thickness along the way. */
const limb = (a: [number, number, number, number], b: [number, number, number, number]): Solid => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const long = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]];
    const t = Math.min(1, Math.max(0, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / long));
    return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - (a[3] + (b[3] - a[3]) * t);
  };
};

/** Spins an outline of [radius, height] points. Repeating a point keeps that edge crisp. */
function turned(outline: [number, number][]) {
  return new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), 56);
}

/** The rounded edge between two heights, bulging out to `r`. */
const bead = (r: number, from: number, to: number): [number, number][] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8 - 0.5) * Math.PI;
    const half = (to - from) / 2;
    return [r - half + Math.cos(a) * half, from + half + Math.sin(a) * half];
  });

const curve = (points: [number, number][], steps: number): [number, number][] =>
  new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(steps).map((p) => [p.x, p.y]);

const foot: [number, number][] = [[0, 0], ...bead(5.3, 0, 1.7), ...bead(4.6, 1.9, 2.9)];

const join = (parts: THREE.BufferGeometry[]) => {
  const flat = parts.map((part) => {
    const g = part.index ? part.toNonIndexed() : part;
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    return g;
  });
  return mergeGeometries(flat);
};

function pawn() {
  return turned([...foot, ...curve([[4.1, 3], [2.7, 4.6], [1.9, 7], [1.7, 8.6]], 18), ...bead(3, 8.6, 9.4),
    ...Array.from({ length: 22 }, (_, i): [number, number] => { const a = -1.05 + (i / 21) * (Math.PI / 2 + 1.05); return [Math.cos(a) * 2.7, 11.5 + Math.sin(a) * 2.7]; })]);
}

function rook() {
  const parts: THREE.BufferGeometry[] = [turned([...foot, ...curve([[4.3, 3], [3.3, 5], [2.9, 8], [3.1, 11]], 20), ...bead(4, 11, 12), [3.9, 12], [4.1, 13.4], [4.1, 13.4], [3.1, 13.4], [3.1, 13.4], [3, 12.9], [0, 12.9]])];
  for (let i = 0; i < 6; i++) {
    const from = (i / 6) * Math.PI * 2 + 0.17, to = from + Math.PI / 3 - 0.34;
    const wall = new THREE.Shape().absarc(0, 0, 4.1, from, to, false).absarc(0, 0, 3.1, to, from, true);
    const merlon = new THREE.ExtrudeGeometry(wall, { depth: 1.8, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 8 });
    merlon.rotateX(-Math.PI / 2).translate(0, 13.4, 0);
    parts.push(merlon);
  }
  return join(parts);
}

function bishop() {
  const head: Solid = (x, y, z) => {
    const r = Math.hypot(x, z);
    const drop = Math.hypot(r * (1 + Math.max(0, y - 15.2) * 0.13), (y - 15.2) * 0.78) - 2.75;
    // The mitre's cut, leaning over the shoulder.
    const cut = Math.max(Math.abs((y - 16.4) * 0.8 + (x - 1.5) * 0.62) - 0.3, 0.2 - x);
    return -melt(-drop, cut, 0.45);
  };
  return join([
    turned([...foot, ...curve([[4.2, 3], [2.8, 5], [1.9, 8.5], [1.6, 11.4]], 22), ...bead(3.2, 11.2, 12), ...bead(2.5, 12.1, 12.8), [0, 12.8]]),
    carve(head, [[-3.4, 11.6, -3.4], [3.4, 20, 3.4]], 0.11),
    new THREE.SphereGeometry(0.72, 24, 16).translate(0, 19.1, 0),
  ]);
}

/** Looks along -z, at the pawns it's after. */
function knight() {
  const chest = limb([0, 4.4, -0.2, 3.5], [0, 8, 0.4, 3]);
  const neck = limb([0, 8, 0.4, 3], [0, 13.4, 0.9, 2.35]);
  const poll = limb([0, 13.4, 0.9, 2.35], [0, 16.2, -0.5, 1.95]);
  const face = limb([0, 16.1, -0.6, 1.95], [0, 12.7, -5, 1.15]);
  const jaw = limb([0, 14.4, -0.9, 1.9], [0, 12.4, -3.6, 1]);
  const nose = limb([0, 12.75, -5, 1.2], [0, 12, -5.5, 0.95]);
  const mouth = limb([-3, 11.95, -5.9, 0.16], [3, 11.95, -5.9, 0.16]);
  const lips = limb([0, 11.95, -6.4, 0.2], [0, 12.45, -4.3, 0.1]);
  const mane = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return { y: 17.9 - t * 11.2, z: 0.1 + Math.sin(t * 2.2) * 3.4 + t * 0.6, r: 1.35 - t * 0.2 };
  });
  const solid: Solid = (sx, y, z) => {
    const x = Math.abs(sx);
    const wide = x * 1.14;
    let d = melt(chest(wide, y, z), neck(wide, y, z), 1.6);
    d = melt(d, poll(wide, y, z), 1.6);
    d = melt(d, melt(face(wide * 1.12, y, z), jaw(wide * 1.05, y, z), 0.9), 0.9);
    d = melt(d, nose(wide * 1.05, y, z), 0.8);
    // Cheekbone, brow and nostril.
    d = melt(d, Math.hypot(x - 1.05, y - 14.3, z + 1) - 1.15, 0.7);
    d = melt(d, Math.hypot(x - 1.35, y - 16.05, (z + 1.9) * 0.8) - 0.5, 0.5);
    d = Math.max(d, -(Math.hypot(x - 1.75, y - 15.45, (z + 2.1) * 0.75) - 0.42));
    d = Math.min(d, Math.hypot(x - 1.42, y - 15.4, z + 2.1) - 0.42);
    d = Math.max(d, -(Math.hypot((x - 1.1) * 0.8, y - 12.75, z + 5.75) - 0.32));
    d = Math.max(d, -Math.min(mouth(x, y, z), melt(lips(0, y, z), 9, 0.1)));
    // The mane: a row of locks, thin from the front.
    for (const m of mane) d = melt(d, Math.hypot(x * 1.5, (y - m.y) * 1.15 + (z - m.z) * 0.5, z - m.z) - m.r, 0.28);
    const ear = limb([0.85, 17, -0.4, 0.72], [1.15, 19.6, -0.75, 0.12]);
    d = melt(d, ear(x, y, z), 0.45);
    d = Math.max(d, -(Math.hypot((x - 1.05) * 1.5, (y - 18) * 0.55, z + 1.25) - 0.42));
    return Math.max(d, 3.4 - y);
  };
  return join([turned([...foot, ...bead(4.2, 3, 4.1), [0, 4.1]]), carve(solid, [[-4.6, 3, -7.6], [4.6, 20.4, 5.6]], 0.19)]);
}

function queen() {
  const parts: THREE.BufferGeometry[] = [turned([...foot, ...curve([[4.4, 3], [3, 5.4], [2, 10], [1.8, 15]], 24), ...bead(3.5, 14.8, 15.7), ...bead(2.7, 15.8, 16.5), ...curve([[2.1, 16.5], [2.3, 18.4], [3.5, 20.6]], 12), [3.5, 20.6], [2.7, 20.6], [2.7, 20.6], ...curve([[2.2, 20.3], [1.6, 21.4], [0, 21.9]], 8)])];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    parts.push(new THREE.SphereGeometry(0.62, 16, 12).translate(Math.cos(a) * 3.05, 20.9, Math.sin(a) * 3.05));
  }
  parts.push(new THREE.SphereGeometry(0.95, 24, 16).translate(0, 22.6, 0));
  return join(parts);
}

function king() {
  return join([
    turned([...foot, ...curve([[4.5, 3], [3.2, 5.4], [2.2, 10], [2, 15.6]], 24), ...bead(3.7, 15.4, 16.3), ...bead(2.9, 16.4, 17.1), ...curve([[2.3, 17.1], [2.6, 19], [3.3, 21.2]], 12), ...bead(3.4, 21.2, 21.9), ...curve([[3, 21.9], [1.8, 22.9], [0, 23.2]], 10)]),
    new THREE.BoxGeometry(0.95, 3.6, 0.95).translate(0, 24.6, 0),
    new THREE.BoxGeometry(2.9, 0.95, 0.95).translate(0, 25, 0),
  ]);
}

/** Each is only carved once, however many boards it stands on. */
const once = (make: () => THREE.BufferGeometry) => {
  let made: THREE.BufferGeometry | undefined;
  return () => (made ??= make());
};
export const carvings = { p: once(pawn), r: once(rook), b: once(bishop), n: once(knight) };
export const royals = { q: once(queen), k: once(king) };
