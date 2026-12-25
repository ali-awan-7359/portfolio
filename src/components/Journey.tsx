"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { clamp, mix, smooth } from "@/journey/route";
import { journey } from "@/journey/state";
import type { Shot, World } from "@/journey/world";
import { irisColour, IRISES } from "@/lib/iris";

type Key = { y: number; values: number[] };

/** Eases between the two keys either side of y. */
function between(keys: Key[], y: number, ease: boolean) {
  const next = keys.findIndex((key) => key.y > y);
  if (next === 0) return keys[0].values;
  if (next < 0) return keys[keys.length - 1].values;
  const a = keys[next - 1], b = keys[next];
  const t = ease ? smooth(a.y, b.y, y) : (y - a.y) / (b.y - a.y);
  return a.values.map((value, i) => mix(value, b.values[i], t));
}

// Next keeps a page alive after you leave it, so its world is kept too.
const worlds = new WeakMap<HTMLCanvasElement, Promise<World | null>>();
const moonImage = () => `/iris/${IRISES[irisColour.get()].name.toLowerCase()}.webp`;
const build = (canvas: HTMLCanvasElement) => {
  const made = worlds.get(canvas) ?? import("@/journey/world").then(({ createWorld }) => createWorld(canvas, moonImage())).catch(() => null);
  worlds.set(canvas, made);
  return made;
};

/**
 * One continuous shot behind the page. Every element with data-road="from to" and
 * data-shot="back up side look lift fov pan left right" (the last two darken that side for the words) says where the car is, and how it's filmed, while that element is read.
 */
export default function Journey({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = root.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const parts = [...box.querySelectorAll<HTMLElement>("[data-road]")];
    let world: World | null = null;
    let gone = false, frame = 0, last = 0, spent = 0, frames = 0;
    let s = -1, light = -1, end = 0, wide = 1;
    let road: Key[] = [], shots: Key[] = [];
    const aim = { x: 0, y: 0 }, mouse = { x: 0, y: 0 };

    const measure = () => {
      road = [];
      shots = [];
      parts.forEach((part, i) => {
        const top = part.getBoundingClientRect().top + scrollY - innerHeight / 2;
        const height = part.offsetHeight;
        const [from, to] = (part.dataset.road ?? "0 0").split(" ").map(Number);
        const given = (part.dataset.shot ?? "").split(" ").map(Number);
        const shot = Array.from({ length: 9 }, (_, k) => given[k] ?? 0);
        const hold = Math.min(height * 0.4, innerHeight * 0.45);
        // With reduced motion the camera cuts from place to place instead of travelling.
        const middle = (from + to) / 2;
        road.push({ y: i ? top : 0, values: [calm ? middle : from] }, { y: top + height - 1, values: [calm ? middle : to] });
        shots.push({ y: top + hold, values: shot }, { y: top + height - hold, values: shot });
      });
    };

    const draw = (time: number) => {
      frame = 0;
      if (!world || !road.length) return;
      const gap = Math.min(time - last, 100);
      // Look at a second at a time: a struggling GPU drops frames in bunches.
      if (time - last < 400) {
        spent += time - last;
        frames++;
      }
      last = time;
      if (spent > 1000) {
        if ((1000 * frames) / spent < 50) world.lowerQuality();
        spent = frames = 0;
      }
      const [target] = between(road, scrollY, false);
      const follow = (rate: number) => (calm ? 1 : 1 - Math.exp((-gap / 1000) * rate));
      s = s < 0 ? target : mix(s, target, follow(6));
      const sunAt = journey.light ?? s;
      light = light < 0 ? sunAt : mix(light, sunAt, follow(journey.light === null ? 9 : 4));
      mouse.x = mix(mouse.x, aim.x, follow(3));
      mouse.y = mix(mouse.y, aim.y, follow(3));

      const [back, up, side, look, lift, fov, pan = 0, left = 0, right = 0] = between(shots, scrollY, true);
      const button = journey.button;
      let moon: Shot["moon"];
      if (button) {
        const spot = button.getBoundingClientRect();
        const close = clamp((innerHeight * 1.25 - spot.top - spot.height / 2) / (innerHeight * 0.7));
        end = calm ? Number(close > 0.4) : mix(end, close, follow(6));
        wide = mix(wide, button.matches(":hover, :focus-visible") ? 1.1 : 1, follow(8));
        if (end > 0.001) moon = { x: spot.left + spot.width / 2, y: spot.top + spot.height / 2, radius: button.offsetWidth / 2, weight: end * end * (3 - 2 * end), wide };
      }
      world.draw({ back, up, side, look, lift, fov, pan, s, light, moon, title: journey.title }, time / 1000, mouse);
      if (leftRef.current) leftRef.current.style.opacity = String(left * (1 - end));
      if (rightRef.current) rightRef.current.style.opacity = String(right * (1 - end));
      if (!calm) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (calm || e.pointerType !== "mouse") return;
      aim.x = (e.clientX / innerWidth) * 2 - 1;
      aim.y = (e.clientY / innerHeight) * 2 - 1;
    };
    const resize = new ResizeObserver(() => {
      measure();
      request();
    });
    resize.observe(box);
    const unsubscribe = irisColour.subscribe(() => {
      world?.recolour(moonImage());
      setTimeout(request, 400);
    });
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", request, { passive: true });

    build(canvas).then((made) => {
      if (gone || !made) return;
      world = made;
      world.recolour(moonImage());
      measure();
      journey.on = true;
      box.dataset.on = "";
      request();
    });

    return () => {
      gone = true;
      journey.on = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      unsubscribe();
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", request);
    };
  }, []);

  return (
    <div ref={root} className="journey black">
      <canvas ref={canvasRef} className="valley" aria-hidden="true" />
      <div ref={leftRef} className="shade left" />
      <div ref={rightRef} className="shade right" />
      <div className="story">{children}</div>
    </div>
  );
}
