/** The Karakoram Highway as seen from above: where the road runs and what lies beside it. */

export const STOPS = [
  { id: "skardu", name: "Skardu", note: "Cold desert", metres: 2230, seasons: "111222222211", ground: "#f0ece1" },
  { id: "fairy", name: "Fairy Meadows", note: "Pines below Nanga Parbat", metres: 3300, seasons: "000012222100", ground: "#a8c873" },
  { id: "hunza", name: "Hunza", note: "Apricot blossom", metres: 2500, seasons: "111222222211", ground: "#d6e09c" },
  { id: "passu", name: "Passu", note: "Rock spires", metres: 2400, seasons: "111222222211", ground: "#dcc09a" },
  { id: "khunjerab", name: "Khunjerab Pass", note: "The Chinese border", metres: 4693, seasons: "000122222110", ground: "#101c38" },
];

// Units are pixels at full size. The road climbs the screen, so it starts at the largest y.
export const WIDTH = 1800;
const GAP = 1350;
const MARGIN = 900;
export const LENGTH = MARGIN * 2 + GAP * (STOPS.length - 1);
export const ROAD = 112;
export const WATER = 66;
const SIDE = 230;

export const stopY = (i: number) => LENGTH - MARGIN - i * GAP;
/** The road runs on the right at the first stop, then swaps sides at every stop. */
export const stopX = (i: number) => (i % 2 ? -SIDE : SIDE);
export const START = stopY(0);
export const END = stopY(STOPS.length - 1) - 60;
export const RIVER = (stopY(2) + stopY(3)) / 2;
export const HERD = stopY(2) + 330;

export function roadX(y: number) {
  const along = (START - y) / GAP;
  const i = Math.floor(along);
  if (along <= 0) return SIDE;
  if (i >= STOPS.length - 1) return stopX(STOPS.length - 1);
  // Straight past each stop, with one bend in between.
  const t = Math.max(0, Math.min(1, (along - i - 0.17) / 0.66));
  return stopX(i) + ((stopX(i + 1) - stopX(i)) * (1 - Math.cos(Math.PI * t))) / 2;
}

export function altitude(y: number) {
  const along = Math.max(0, Math.min(STOPS.length - 1, (START - y) / GAP));
  const i = Math.min(STOPS.length - 2, Math.floor(along));
  return STOPS[i].metres + (STOPS[i + 1].metres - STOPS[i].metres) * (along - i);
}

export function roadPath(from: number, to: number) {
  let path = "";
  for (let y = from; y <= to; y += 20) path += `${path ? "L" : "M"}${roadX(y).toFixed(1)} ${y}`;
  return path;
}

const riverY = (x: number) => RIVER + x * 0.09 + Math.sin(x / 170) * 26;
export const riverPath = () => {
  let path = "";
  for (let x = -WIDTH / 2 - 40; x <= WIDTH / 2 + 40; x += 20) path += `${path ? "L" : "M"}${x} ${riverY(x).toFixed(1)}`;
  return path;
};

export const LAND: [y: number, colour: string][] = [
  [0, STOPS[4].ground],
  [stopY(4) + 330, STOPS[4].ground],
  [stopY(4) + 560, "#35306a"],
  [stopY(4) + 780, "#a14f74"],
  [stopY(4) + 960, "#f0935a"],
  ...[3, 2, 1, 0].flatMap((i): [number, string][] => [
    [stopY(i) - 330, STOPS[i].ground],
    [stopY(i) + 330, STOPS[i].ground],
  ]),
];

/** Symbol, share of attempts, radius, and the most allowed at one stop. */
const THINGS: [id: string, weight: number, radius: number, max: number][][] = [
  [["dune", 5, 62, 99], ["bare-tree", 3, 26, 22], ["boulder", 1, 18, 14]],
  [["pine", 14, 30, 999], ["tent", 1, 24, 4], ["boulder", 1, 18, 12]],
  [["blossom", 6, 34, 99], ["blossom-white", 4, 34, 99], ["goat", 5, 14, 14]],
  [["outcrop", 4, 46, 99], ["boulder", 6, 18, 20], ["scrub", 4, 12, 30]],
  [["snow-patch", 6, 56, 99], ["yak", 3, 20, 8]],
];

/** Seeded, so the landscape is the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Throws things at the land and keeps whatever misses the road, the river, the words and each other. */
export function scatter() {
  const placed: { x: number; y: number; r: number }[] = [];
  let markup = "";
  STOPS.forEach((_, i) => {
    const top = i === STOPS.length - 1 ? 0 : stopY(i) - GAP / 2;
    const bottom = i ? stopY(i) + GAP / 2 : LENGTH;
    const total = THINGS[i].reduce((sum, [, weight]) => sum + weight, 0);
    const random = seeded(i * 977 + 11);
    const words = i % 2 ? [-120, 390] : [-390, 130];

    for (const [id, weight, radius, max] of [...THINGS[i]].sort((a, b) => b[2] - a[2])) {
      let count = 0;
      for (let n = (700 * weight) / total; n > 0 && count < max; n--) {
        const x = (random() - 0.5) * WIDTH;
        const y = top + random() * (bottom - top);
        const scale = 0.7 + random() * 0.55;
        const turn = Math.round(random() * 360);
        const r = radius * scale;
        const roadGap = Math.min(...[-r, 0, r].map((d) => Math.abs(roadX(y + d) - x)));
        if (
          roadGap < (ROAD / 2 + r + 8) * 1.2 ||
          Math.abs(riverY(x) - y) < WATER / 2 + r + 14 ||
          (x > words[0] - r && x < words[1] + r && Math.abs(y - stopY(i)) < 130 + r) ||
          (Math.abs(y - HERD) < 110 + r && roadGap < 170 + r) ||
          placed.some((p) => Math.hypot(p.x - x, p.y - y) < (p.r + r) * 0.95)
        ) continue;
        placed.push({ x, y, r });
        count++;
        // Light falls from the top left, so only the animals are turned.
        const rotate = id === "goat" || id === "yak" ? ` rotate(${turn})` : "";
        markup += `<use href="#${id}" transform="translate(${x.toFixed()} ${y.toFixed()}) scale(${scale.toFixed(2)})${rotate}"/>`;
      }
    }
  });
  return markup;
}
