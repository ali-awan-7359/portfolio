const pineRing = (radius: number) =>
  Array.from({ length: 18 }, (_, index) => {
    const reach = index % 2 ? radius * 0.68 : radius;
    const angle = (index / 18) * Math.PI * 2;
    return `${(Math.cos(angle) * reach).toFixed(1)},${(Math.sin(angle) * reach).toFixed(1)}`;
  }).join(" ");

const petals = [
  [-14, -8, 14],
  [8, -15, 14],
  [17, 4, 13],
  [3, 14, 15],
  [-15, 11, 12],
  [0, 0, 15],
];

function Blossom({ id, colours }: { id: string; colours: [string, string] }) {
  return (
    <g id={id}>
      <ellipse cx="8" cy="10" rx="31" ry="28" fill="#5d6b2c" opacity=".35" />
      {petals.map(([x, y, r]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={colours[0]} />
      ))}
      {petals.map(([x, y, r]) => (
        <circle
          key={`${x}${y}`}
          cx={x - 4}
          cy={y - 4}
          r={r * 0.55}
          fill={colours[1]}
        />
      ))}
    </g>
  );
}

/** Everything seen from above, like the road, and lit from the top left. */
export default function SceneryDefs() {
  return (
    <>
      <g id="pine">
        <circle cx="9" cy="11" r="27" fill="#4b6a2f" opacity=".45" />
        <polygon points={pineRing(30)} fill="#1f4a2c" />
        <polygon points={pineRing(21)} fill="#2c6239" />
        <polygon points={pineRing(12)} fill="#3f7d47" transform="translate(-2 -2)" />
      </g>

      <Blossom id="blossom" colours={["#dd7fa3", "#f2aec5"]} />
      <Blossom id="blossom-white" colours={["#eccdd3", "#fff6f5"]} />

      <g id="dune">
        <path d="M-62 14Q-30-30 22-20 54-14 62 12 30-4 4 4-30 14-62 14Z" fill="#d9b878" />
        <path d="M-62 14Q-30 14 4 4 30-4 62 12 34 20 6 22-32 26-62 14Z" fill="#b8935a" />
        <path d="M-40 4Q-14-18 20-14" stroke="#ecd6a4" strokeWidth="3" />
      </g>

      <g id="bare-tree" stroke="#5a4a3c" strokeLinecap="round">
        <path d="M6 8 26 26" strokeWidth="5" opacity=".2" />
        <path d="M0 0-22-10M0 0-8-24M0 0 14-20M0 0 24-2M0 0 12 20M0 0-12 20" strokeWidth="3" />
        <path d="M-13-6-20-20M-5-15-14-24M8-11 22-16M14-1 22 9M7 12 0 24M-7 12-22 10" strokeWidth="1.8" />
      </g>

      <g id="boulder">
        <path d="M-10 14 4 20 22 14 22 0 8-8Z" fill="#000" opacity=".18" />
        <path d="M-17 4-10-12 6-16 17-4 13 12-6 15Z" fill="#8d8478" />
        <path d="M-17 4-10-12 6-16 2-2Z" fill="#b9b0a2" />
      </g>

      <g id="outcrop">
        <path d="M-30 26 10 40 52 20 46-6Z" fill="#000" opacity=".16" />
        <path d="M-46 12-30-20-6-34 26-28 44-4 30 22-8 30Z" fill="#a0673a" />
        <path d="M-46 12-30-20-6-34-2-6Z" fill="#cf9560" />
        <path d="M-6-34 26-28 14-2-2-6Z" fill="#bb7d4a" />
        <path d="M-46 12-2-6-8 30Z" fill="#8a5630" />
        <path d="M-6-34 8-31 4-18-8-20Z" fill="#fff" opacity=".85" />
      </g>

      <g id="scrub">
        <circle cx="3" cy="4" r="11" fill="#000" opacity=".12" />
        <circle cx="-4" cy="0" r="7" fill="#87804a" />
        <circle cx="5" cy="-3" r="7" fill="#9c9558" />
        <circle cx="2" cy="6" r="6" fill="#736c3c" />
      </g>

      <g id="tent">
        <path d="M-14 16 24 22 28-4Z" fill="#000" opacity=".2" />
        <path d="M-20-14 0-14 0 16-20 16Z" fill="#ffc21a" />
        <path d="M0-14 20-14 20 16 0 16Z" fill="#d18f00" />
        <path d="M0 16-6 16 0 2 6 16Z" fill="#3a2f12" />
      </g>

      <g id="goat">
        <ellipse cx="3" cy="3" rx="7" ry="12" fill="#000" opacity=".18" />
        <ellipse rx="6.5" ry="11" fill="#7a4524" />
        <ellipse cy="3" rx="5" ry="5" fill="#f0e6da" />
        <ellipse cy="-13" rx="3.8" ry="5" fill="#5c3119" />
        <path d="M-2-14Q-7-12-7-7M2-14Q7-12 7-7" stroke="#e6d9bd" strokeWidth="1.8" />
      </g>

      <g id="snow-patch">
        <path d="M-56 6Q-44-24-10-20 14-34 36-18 60-10 54 10 38 28 8 22-22 34-42 22-58 20-56 6Z" fill="#7186b5" />
        <path d="M-46 2Q-34-18-8-14 14-26 32-12 46-6 42 4 20-4 0 2-24 8-46 2Z" fill="#c2cfe9" />
      </g>

      <g id="yak">
        <ellipse rx="12" ry="18" fill="#3b2f3f" />
        <ellipse cy="4" rx="8" ry="11" fill="#6b5768" />
        <ellipse cy="-19" rx="6" ry="7" fill="#2a212d" />
        <path d="M-5-20Q-16-20-15-30M5-20Q16-20 15-30" stroke="#d8d2c4" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </>
  );
}
