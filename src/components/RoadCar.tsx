/** The car from above, heading down the page. */
export const Car = () => (
  <g className="cue-car">
    <path className="cue-beam" d="M26 70L12 136H60L46 70Z" />
    <rect x="22" y="18" width="28" height="54" rx="8" />
    <path className="cue-glass" d="M26 52H46L44 60H28ZM27 27H45V32H27Z" />
    <path className="cue-lamps" d="M25 70H31M41 70H47" />
  </g>
);

/** A stretch of road seen from above, with the car driving down it. The hero's copy carries the headlight gradient. */
export default function RoadCar({ light = false }: { light?: boolean }) {
  return (
    <svg className="road-car" viewBox="0 0 72 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path className="cue-road" d="M0 0H72V150H0Z" />
      <path className="cue-edge" d="M5 0V150M67 0V150" />
      <path className="cue-dash" d="M36 -40V190" />
      <Car />
      {light && (
        <defs>
          <linearGradient id="cue-light" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity="0.75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
      )}
    </svg>
  );
}
