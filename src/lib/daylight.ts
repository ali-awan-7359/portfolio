// hour, light on the land, strength of that light, glow at the horizon
const LIGHT: [number, [number, number, number], number, number][] = [
  [5, [24, 34, 92], 0.86, 0.1],
  [6.5, [255, 150, 110], 0.62, 0.55],
  [9, [255, 240, 220], 0.15, 0],
  [15, [255, 244, 226], 0.1, 0],
  [18, [255, 128, 62], 0.68, 0.6],
  [20, [16, 22, 70], 0.9, 0.08],
  [22, [12, 16, 52], 0.92, 0.03],
];

/** How a photo taken at midday should be tinted at another hour. */
export function lightAt(hour: number) {
  const next = Math.max(1, LIGHT.findIndex(([h]) => h >= hour));
  const [h0, c0, s0, g0] = LIGHT[next - 1];
  const [h1, c1, s1, g1] = LIGHT[next];
  const t = (hour - h0) / (h1 - h0);
  return {
    colour: `rgb(${c0.map((c, i) => Math.round(c + (c1[i] - c) * t)).join(" ")})`,
    strength: s0 + (s1 - s0) * t,
    glow: g0 + (g1 - g0) * t,
  };
}
