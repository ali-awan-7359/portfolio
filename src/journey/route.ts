/** The highway as a line through space, and what the land and sky do along it. Distances are metres-ish. */

export const LENGTH = 2700;
export const STOPS = [
  { name: "Skardu", at: 150, metres: 2230 },
  { name: "Fairy Meadows", at: 760, metres: 3300 },
  { name: "Hunza", at: 1330, metres: 2500 },
  { name: "Passu", at: 1890, metres: 2400 },
  { name: "Khunjerab Pass", at: 2480, metres: 4693 },
] as const;

export const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Reads a value off a list of [position, value] keys, easing between them. */
export function along(keys: readonly (readonly [number, number])[], s: number) {
  const next = keys.findIndex(([at]) => at >= s);
  if (next <= 0) return next === 0 ? keys[0][1] : keys[keys.length - 1][1];
  const [a, from] = keys[next - 1];
  const [b, to] = keys[next];
  return mix(from, to, smooth(a, b, s));
}

export const roadX = (s: number) => 46 * Math.sin(s * 0.0062) + 17 * Math.sin(s * 0.0147 + 1.3);
const HEIGHTS = STOPS.map(({ at, metres }) => [at, (metres - 2230) * 0.05] as const);
export const roadY = (s: number) => along(HEIGHTS, s) + 1.6 * Math.sin(s * 0.011);

/** How much of each stop's landscape there is at s. The five shares add up to 1. */
export function zones(s: number) {
  const shares = [0, 0, 0, 0, 0];
  for (let i = 0; i < STOPS.length; i++) {
    const before = i ? (STOPS[i - 1].at + STOPS[i].at) / 2 : -1e4;
    const after = i < 4 ? (STOPS[i].at + STOPS[i + 1].at) / 2 : 1e5;
    shares[i] = smooth(before - 70, before + 70, s) * (1 - smooth(after - 70, after + 70, s));
  }
  return shares;
}

const hash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
export function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), u), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v);
}
/** Sharp crests, with more detail near the tops, the way ridges erode. */
function ridged(x: number, y: number, octaves: number) {
  let sum = 0, size = 0.5, weight = 1;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(noise(x, y) * 2 - 1);
    n *= n * weight;
    weight = clamp(n * 1.9);
    sum += n * size;
    size *= 0.5;
    const nx = x * 1.62 + y * 1.17 + 13.7;
    y = y * 1.62 - x * 1.17 + 7.1;
    x = nx;
  }
  return sum;
}

/** The Passu Cones: a row of steep spires, each a leaning pyramid with gullies down it. */
function cones(x: number, s: number) {
  let top = 0;
  const cx = Math.floor(x / 52), cs = Math.floor(s / 52);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const a = cx + i, b = cs + j;
    const px = (a + 0.2 + 0.6 * hash(a + 31, b)) * 52, ps = (b + 0.2 + 0.6 * hash(a, b + 57)) * 52;
    const high = 95 + 190 * hash(a + 7, b + 11);
    const angle = Math.atan2(s - ps, x - px);
    const gully = 1 + 0.13 * Math.sin(angle * 9 + a) + 0.07 * Math.sin(angle * 21 + b);
    const far = (Math.hypot(x - px, (s - ps) * 0.85) * gully) / (31 + high * 0.1);
    top = Math.max(top, high * Math.max(0, 1 - far) ** 1.12);
  }
  return top;
}

export const RIVER = 44;
/** Height of the land, where d is the distance to the right of the road. */
export function land(d: number, s: number) {
  const x = roadX(s) + d;
  const far = Math.abs(d);
  const z = zones(s);
  // Skardu is a wide valley of dunes. Passu's walls stand right over the road.
  const start = z[0] * 120 + z[1] * 62 + z[2] * 74 + z[3] * 58 + z[4] * 58;
  const reach = z[0] * 260 + z[1] * 230 + z[2] * 240 + z[3] * 230 + z[4] * 210;
  const tall = z[0] * 300 + z[1] * 290 + z[2] * 330 + z[3] * 75 + z[4] * 230;
  const rise = smooth(start, start + reach, far);
  const ridge = ridged(x * 0.0052 + 3.1, s * 0.0052, 7);
  const spires = z[3] > 0.01 ? z[3] * smooth(56, 105, far) * (1 - 0.5 * smooth(260, 420, far)) * cones(x, s) : 0;
  const mountains = rise * tall * (0.16 + 1.15 * ridge) + spires;
  const dunes = z[0] * smooth(9, 50, far) * 15 * (1 - Math.abs(noise(x * 0.017 + s * 0.008, s * 0.021) * 2 - 1)) ** 1.7;
  const meadow = (1 - z[0]) * smooth(7, 40, far) * (noise(x * 0.03, s * 0.03) * 7 + noise(x * 0.11, s * 0.11) * 1.4 - 2);
  const bank = d - RIVER - 7 * Math.sin(s * 0.013);
  const river = Math.exp(-(bank * bank) / 170) * 9 * (1 - z[0] * 0.6);
  return roadY(s) + (dunes + meadow) * (1 - rise * 0.5) + mountains - river - 0.35;
}
export const riverD = (s: number) => RIVER + 7 * Math.sin(s * 0.013);
