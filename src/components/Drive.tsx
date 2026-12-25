"use client";

import { useEffect, useId, useRef, useState } from "react";
import { altitude, END, HERD, LAND, LENGTH, RIVER, ROAD, riverPath, roadPath, roadX, scatter, START, STOPS, stopY, WATER, WIDTH } from "@/lib/drive";
import SceneryDefs from "./SceneryDefs";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const metres = (n: number) => `${Math.round(n).toLocaleString("en-GB")} m`;
const VIEW = `${-WIDTH / 2} 0 ${WIDTH} ${LENGTH}`;

// Where each goat stands before the car turns up: across the road, along it, and which way it runs.
const GOATS = [[-30, -62, -1], [14, -40, 1], [-8, -8, -1], [34, 6, 1], [-36, 34, -1], [8, 52, 1], [30, 78, 1]];
const FLAKES = Array.from({ length: 40 }, (_, i) => ({
  left: `${((i * 61.8) % 100).toFixed(1)}%`,
  width: 3 + (i % 4) * 1.5,
  height: 3 + (i % 4) * 1.5,
  animationDuration: `${7 + (i % 7) * 1.3}s`,
  animationDelay: `${-((i * 3.7) % 17).toFixed(1)}s`,
}));

// The altitude profile, in percent of its box.
const profileX = (y: number) => 10 + (80 * (START - y)) / (START - stopY(STOPS.length - 1));
const profileY = (m: number) => 88 - ((m - 2230) / (4693 - 2230)) * 76;
const PROFILE = STOPS.map((stop, i) => `${profileX(stopY(i))},${profileY(stop.metres)}`).join(" ");

function World({ scenery, land }: { scenery: string; land: string }) {
  const road = roadPath(0, LENGTH);
  const river = riverPath();
  const bridge = roadPath(RIVER - 80, RIVER + 80);
  return (
    <svg viewBox={VIEW} fill="none">
      <defs>
        <linearGradient id={land} x2="0" y2="1">
          {LAND.map(([y, colour]) => <stop key={y} offset={y / LENGTH} stopColor={colour} />)}
        </linearGradient>
        <SceneryDefs />
      </defs>
      <rect x={-WIDTH / 2} width={WIDTH} height={LENGTH} fill={`url(#${land})`} />
      <path d={river} stroke="#f4e6cc" strokeWidth={WATER * 1.35} />
      <path d={river} stroke="#2f9db0" strokeWidth={WATER} />
      <path d={river} stroke="#9fe0e2" strokeWidth="5" strokeDasharray="46 74" strokeLinecap="round" />
      <g dangerouslySetInnerHTML={{ __html: scenery }} />
      <path d={bridge} stroke="#5c4a3a" strokeWidth={ROAD * 1.24} />
      <path d={bridge} stroke="#e9e2d5" strokeWidth={ROAD * 1.16} />
      <path d={road} stroke="#414143" strokeWidth={ROAD} />
      <path d={road} stroke="#ffc21a" strokeWidth={ROAD * 0.9} />
      <path d={road} stroke="#414143" strokeWidth={ROAD * 0.84} />
      <path d={road} stroke="#f3f3ef" strokeWidth="4" strokeDasharray="26 30" />
      {STOPS.map((stop, i) => {
        const words = stop.name.split(" ");
        const x = i % 2 ? -100 : -345;
        const top = stopY(i) - (words.length - 1) * 42;
        return (
          <g key={stop.id} fill={i === STOPS.length - 1 ? "#fff" : "#1d1e20"}>
            {words.map((word, n) => <text key={word} className="place-name" x={x} y={top + n * 84}>{word}</text>)}
            <text className="place-note" x={x + 4} y={top + words.length * 84 - 36}>{stop.note}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** A pinned view from above a car. Scrolling drives it up the highway, from noon to a snowy night. */
export default function Drive() {
  const outer = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const car = useRef<SVGGElement>(null);
  const beams = useRef<SVGGElement>(null);
  const herd = useRef<SVGGElement>(null);
  const snow = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLElement>(null);
  const dot = useRef<HTMLElement>(null);
  const [scenery, setScenery] = useState("");
  const [at, setAt] = useState(0);
  const id = useId();

  // The land is only drawn once someone is on the way to it.
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      setScenery(scatter());
    }, { rootMargin: "150% 0px" });
    near.observe(el);
    return () => near.disconnect();
  }, []);

  useEffect(() => {
    const el = outer.current;
    const view = scene.current;
    if (!scenery || !el || !view) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let y = -1;
    let frame = 0;

    const drive = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const target = START + (END - START) * clamp(-box.top / (box.height - innerHeight));
      // Easing towards the target makes the car pull away and brake.
      y = y < 0 || calm.matches ? target : y + (target - y) * 0.14;

      const w = view.clientWidth;
      const h = view.clientHeight;
      const scale = Math.max(Math.min(1, w / 720), w / WIDTH);
      const top = Math.max(0, Math.min(LENGTH - h / scale, y - (h * 0.6) / scale));
      if (world.current) world.current.style.transform = `translate(${(w - WIDTH * scale) / 2}px, ${-top * scale}px) scale(${scale})`;

      const x = roadX(y);
      const turn = (Math.atan2((roadX(y + 12) - roadX(y - 12)) / 24, -1) * 180) / Math.PI;
      car.current?.setAttribute("transform", `translate(${x} ${y}) rotate(${turn})`);

      [...(herd.current?.children ?? [])].forEach((goat, i) => {
        const [across, along, side] = GOATS[i];
        const gy = HERD + along;
        const run = clamp((400 - (y - gy) - i * 12) / 170);
        const from = roadX(gy) + across;
        const to = roadX(gy) + side * (92 + (i % 3) * 22);
        const hop = Math.sin(run * Math.PI * 5) * 7 * (run > 0 && run < 1 ? 1 : 0);
        goat.setAttribute("transform", `translate(${from + (to - from) * run} ${gy + hop}) rotate(${run > 0 ? side * 90 : i * 50})`);
      });

      const dark = clamp((stopY(4) + 900 - y) / 420);
      if (beams.current) beams.current.style.opacity = `${dark}`;
      if (snow.current) {
        snow.current.style.opacity = `${clamp(dark * 2 - 1)}`;
        snow.current.hidden = dark < 0.5;
      }
      const m = altitude(y);
      if (readout.current) readout.current.textContent = metres(m);
      if (dot.current) {
        dot.current.style.left = `${Math.min(90, profileX(y))}%`;
        dot.current.style.top = `${profileY(m)}%`;
      }
      setAt(Math.max(0, Math.min(STOPS.length - 1, Math.round((START - y) / (stopY(0) - stopY(1))))));
      if (Math.abs(target - y) > 0.5) schedule();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(drive);
    };

    const resize = new ResizeObserver(schedule);
    resize.observe(view);
    addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      removeEventListener("scroll", schedule);
    };
  }, [scenery]);

  const goTo = (i: number) => {
    const box = outer.current?.getBoundingClientRect();
    if (box) scrollTo({ top: scrollY + box.top + ((START - stopY(i)) / (START - END)) * (box.height - innerHeight) });
  };

  return (
    <div className="drive" ref={outer}>
      <div className="drive-pin">
        <div className="drive-scene" ref={scene} aria-hidden="true">
          {scenery && (
            <div className="world" ref={world} style={{ width: WIDTH, height: LENGTH }}>
              <World scenery={scenery} land={`${id}land`} />
              <svg viewBox={VIEW} fill="none">
                <defs>
                  <linearGradient id={`${id}beam`} x2="0" y2="1">
                    <stop stopColor="#ffeeb0" stopOpacity=".75" />
                    <stop offset="1" stopColor="#ffeeb0" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <g ref={herd}>{GOATS.map(([, along]) => <use key={along} href="#goat" />)}</g>
                {/* A black Prado from above. */}
                <g ref={car}>
                  <g ref={beams} opacity="0">
                    <path d="M-18 40-62 260H14L-8 40Z" fill={`url(#${id}beam)`} />
                    <path d="M18 40 62 260H-14L8 40Z" fill={`url(#${id}beam)`} />
                  </g>
                  <rect x="-23" y="-45" width="42" height="84" rx="10" fill="#000" opacity=".3" />
                  <path d="M-25 12h6v7h-6zM19 12h6v7h-6z" fill="#1d1e20" />
                  <rect x="-21" y="-42" width="42" height="84" rx="10" fill="#0c0d0f" />
                  <path d="M-16 13Q0 20 16 13L14 5H-14Z" fill="#8fa9ba" />
                  <path d="M-13-34H13L14-29H-14Z" fill="#6d8393" />
                  <rect x="-15" y="-27" width="30" height="31" rx="4" fill="#24272b" />
                  <path d="M-12-25V2M12-25V2" stroke="#8b9298" strokeWidth="2" />
                  <path d="M-18 36l8 4M18 36l-8 4" stroke="#fff3c4" strokeWidth="4" />
                  <path d="M-18-40h7M18-40h-7" stroke="#d3262b" strokeWidth="3" />
                </g>
              </svg>
            </div>
          )}
          <div className="snow" ref={snow} hidden>{FLAKES.map((flake) => <i key={flake.left} style={flake} />)}</div>
        </div>
        <div className="climb wrap">
          <p>
            <b ref={readout}>{metres(STOPS[0].metres)}</b>
            Scroll to drive, or pick a stop.
          </p>
          <div>
            <div className="profile" aria-hidden="true">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <polygon points={`10,100 ${PROFILE} 90,100`} />
                <polyline points={PROFILE} />
              </svg>
              <i ref={dot} style={{ left: "10%", top: `${profileY(2230)}%` }} />
            </div>
            <div className="stops" role="group" aria-label="Drive to a stop">
              {STOPS.map((stop, i) => (
                <button key={stop.id} type="button" aria-current={at === i ? "step" : undefined} onClick={() => goTo(i)}>{stop.name}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
