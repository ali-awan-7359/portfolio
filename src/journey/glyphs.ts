import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const SIZE = 150, BOX = 240, BASE = 172;

/** Follows the edge of the ink in a picture, keeping the ink on the left, and returns each closed line. */
function outlines(ink: (x: number, y: number) => number, side: number) {
  const next = new Map<number, number>(), spots = new Map<number, [number, number]>();
  // Every edge between two pixels has a number: even along the top of a cell, odd down its left.
  const key = (x: number, y: number, down: number) => (y * side + x) * 2 + down;
  const cross = (a: number, b: number) => (0.5 - a) / (b - a);
  for (let y = 0; y < side - 1; y++) for (let x = 0; x < side - 1; x++) {
    const a = ink(x, y), b = ink(x + 1, y), c = ink(x + 1, y + 1), d = ink(x, y + 1);
    const shape = Number(a > 0.5) * 8 + Number(b > 0.5) * 4 + Number(c > 0.5) * 2 + Number(d > 0.5);
    if (shape === 0 || shape === 15) continue;
    const T = key(x, y, 0), L = key(x, y, 1), B = key(x, y + 1, 0), R = key(x + 1, y, 1);
    const line = (from: number, to: number) => {
      next.set(from, to);
      for (const k of [from, to]) spots.set(k, k === T ? [x + cross(a, b), y] : k === B ? [x + cross(d, c), y + 1] : k === L ? [x, y + cross(a, d)] : [x + 1, y + cross(b, c)]);
    };
    const ways: Record<number, [number, number][]> = {
      8: [[L, T]], 4: [[T, R]], 2: [[R, B]], 1: [[B, L]], 7: [[T, L]], 11: [[R, T]], 13: [[B, R]], 14: [[L, B]],
      12: [[L, R]], 3: [[R, L]], 9: [[B, T]], 6: [[T, B]], 5: [[T, R], [B, L]], 10: [[L, T], [R, B]],
    };
    ways[shape].forEach(([from, to]) => line(from, to));
  }
  const loops: [number, number][][] = [];
  while (next.size) {
    const [start] = next.keys();
    const loop: [number, number][] = [];
    for (let k: number | undefined = start; k !== undefined && next.has(k); ) {
      const spot = spots.get(k), to: number | undefined = next.get(k);
      if (spot) loop.push(spot);
      next.delete(k);
      k = to;
    }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}

/** Drops points that hardly bend the line. */
function simplify(points: [number, number][], slack: number): [number, number][] {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1], long = Math.hypot(bx - ax, by - ay);
  let far = 0, at = 0;
  points.forEach(([x, y], i) => {
    const off = long < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long;
    if (off > far) { far = off; at = i; }
  });
  if (far <= slack) return [points[0], points[points.length - 1]];
  return [...simplify(points.slice(0, at + 1), slack).slice(0, -1), ...simplify(points.slice(at), slack)];
}

/** Cuts solid letters out of the page's own font. One unit is the height of the type; they stand on y = 0, centred on x and z. */
export function foundry() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = BOX;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) throw new Error("No canvas to draw letters on");
  c.font = `700 ${SIZE}px ${getComputedStyle(document.body).fontFamily}`;
  c.textAlign = "center";
  const made = new Map<string, THREE.BufferGeometry>();
  return {
    width: (letter: string) => c.measureText(letter).width / SIZE,
    cut(letter: string) {
      const done = made.get(letter);
      if (done) return done;
      c.clearRect(0, 0, BOX, BOX);
      c.fillText(letter, BOX / 2, BASE);
      const { data } = c.getImageData(0, 0, BOX, BOX);
      const loops = outlines((x, y) => data[(y * BOX + x) * 4 + 3] / 255, BOX)
        .map((loop) => simplify([...loop, loop[0]], 0.22).slice(0, -1).map(([x, y]) => new THREE.Vector2((x + 0.5 - BOX / 2) / SIZE, (BASE - y - 0.5) / SIZE)));
      const solid = loops.filter((loop) => THREE.ShapeUtils.area(loop) > 0).map((loop) => ({ loop, shape: new THREE.Shape(loop) }));
      for (const hole of loops.filter((loop) => THREE.ShapeUtils.area(loop) < 0)) {
        const { x, y } = hole[0];
        // Inside whichever outline surrounds it.
        const owner = solid.find(({ loop }) => loop.reduce((inside, p, i) => {
          const q = loop[(i + 1) % loop.length];
          return p.y > y !== q.y > y && x < ((q.x - p.x) * (y - p.y)) / (q.y - p.y) + p.x ? !inside : inside;
        }, false));
        owner?.shape.holes.push(new THREE.Path(hole));
      }
      const geometry = toCreasedNormals(new THREE.ExtrudeGeometry(solid.map(({ shape }) => shape), { depth: 0.2, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -0.1), 0.4);
      made.set(letter, geometry);
      return geometry;
    },
  };
}
