"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { journey } from "@/journey/state";
import { along, KM, plan, ROUTE, STOPS } from "@/lib/trek";

const W = 1000, H = 564;
const spot = (km: number) => { const { u, v } = along(km); return { x: u * W, y: v * H }; };
const line = (points: { u: number; v: number }[]) => points.map(({ u, v }) => `${(u * W).toFixed(1)},${(v * H).toFixed(1)}`).join(" ");
const ALL = line(ROUTE);
/** How long the whole walk takes to watch, in seconds. */
const length = (days: number) => 3.4 * Math.sqrt(days);
const REST = 1.8;

/** Choose how much to walk a day, and watch how long it takes to K2 Base Camp. Without 3D, it's walked on a map. */
export default function Trek() {
  const root = useRef<HTMLDivElement>(null);
  const doneRef = useRef<SVGPolylineElement>(null);
  const walkerRef = useRef<SVGCircleElement>(null);
  const [steps, setSteps] = useState(journey.trek.steps);
  const [day, setDay] = useState(1);
  const { daily, days, camps } = plan(steps);
  const today = Math.min(day, days);
  const night = Math.min(KM, today * daily);
  const [near] = STOPS.reduce((best, stop) => (Math.abs(stop[1] - night) < Math.abs(best[1] - night) ? stop : best));

  useEffect(() => {
    const box = root.current;
    if (!box) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, last = 0, rest = 0;
    const show = (km: number) => {
      journey.trek.km = km;
      // In 3D the flat map is hidden.
      if (!journey.on || !box.closest(".journey")) {
        const { x, y } = spot(km);
        walkerRef.current?.setAttribute("cx", String(x));
        walkerRef.current?.setAttribute("cy", String(y));
        doneRef.current?.setAttribute("points", `${line(ROUTE.filter((p) => p.km < km))} ${x},${y}`);
      }
      const { daily: each, days: all } = plan(journey.trek.steps);
      setDay(Math.min(all, Math.floor(km / each + 1e-6) + 1));
    };
    if (calm) {
      show(KM);
      return;
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const gap = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (journey.trek.km >= KM) {
        rest += gap;
        if (rest < REST) return;
        rest = 0;
        show(0);
      } else {
        show(Math.min(KM, journey.trek.km + (KM / length(plan(journey.trek.steps).days)) * gap));
      }
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    seen.observe(box);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={root} className="trek">
      <div className="trek-map">
        <Image src="/images/steps/baltoro.webp" alt="The Baltoro Glacier from above in evening light, with the path to K2 Base Camp" fill sizes="(max-width: 860px) 92vw, 860px" />
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <polyline className="trek-ahead" points={ALL} />
          <polyline ref={doneRef} className="trek-done" />
          {camps.map((km) => { const { x, y } = spot(km); return <circle key={km} className="trek-camp" cx={x} cy={y} r="5" />; })}
          <circle ref={walkerRef} className="trek-walker" r="11" cx={spot(0).x} cy={spot(0).y} />
        </svg>
        {STOPS.filter(([name]) => name !== "Urdukas" && name !== "Paiju").map(([name, km]) => {
          const { u, v } = along(km);
          return <span key={name} style={{ left: `${u * 100}%`, top: `${v * 100}%` }}>{name}</span>;
        })}
      </div>
      <div className="trek-foot">
        <p className="trek-days"><strong>{days} days</strong> to K2 Base Camp</p>
        <p className="trek-now" aria-hidden="true">Day {today}, near {near}</p>
        <label className="slider">
          <span>Steps a day</span>
          <input
            type="range" min="2000" max="20000" step="500" value={steps} aria-valuetext={`${steps.toLocaleString("en")} steps a day, ${days} days`}
            onChange={(e) => {
              const next = Number(e.target.value);
              setSteps(next);
              journey.trek.steps = next;
              journey.redraw();
            }}
          />
          <output>{steps.toLocaleString("en")}</output>
        </label>
      </div>
    </div>
  );
}
