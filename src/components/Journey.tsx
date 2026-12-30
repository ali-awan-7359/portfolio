"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { clamp, mix, smooth } from "@/journey/route";
import type { Scene } from "@/data/show";
import { journey } from "@/journey/state";
import type { Shot, World } from "@/journey/world";
import { irisColour } from "@/lib/iris";
import { createPace } from "@/lib/pace";

/** The flat element that's laid over the thing it stands for in some worlds. */
const LAID: Partial<Record<string, string>> = { chess: ".puzzle", gaze: ".read" };
/** The camera takes this many seconds to settle in a world, and this long to go to the thing you play with. */
const SETTLE = 4.6, REACH = 1.3;
/** How long a blink from one world to the next takes. */
const BLINK = 620;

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
const build = (canvas: HTMLCanvasElement) => {
  const made = worlds.get(canvas) ?? import("@/journey/world").then(({ createWorld }) => createWorld(canvas)).catch(() => null);
  worlds.set(canvas, made);
  return made;
};

/**
 * One continuous shot behind the page. Every element with data-road="from to" and
 * data-shot="back up side look lift fov pan left right" (the last two darken that side for the words) says where the car is, and how it's filmed, while that element is read.
 * The projects are other worlds, and a blink takes you there. Their shots run on a clock instead of the scroll, so a
 * project takes no room on the page.
 */
export default function Journey({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const lidsRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const box = root.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const parts = [...box.querySelectorAll<HTMLElement>("[data-road]")];
    const stage = box.querySelector<HTMLElement>(".projects");
    let world: World | null = null;
    let gone = false, frame = 0, last = 0;
    let pace: ReturnType<typeof createPace> | null = null;
    let s = -1, light = -1, end = 0, wide = 1;
    let road: Key[] = [], shots: Key[] = [];
    let here = "valley", scene: Scene | undefined, blinked = 0, since = 0, reach = 0, asked = "", filling = false;
    const built = new Set<string>(), failed = new Set<string>();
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
      last = time;
      if (pace) world.setLevel((journey.level = pace.tick(time, journey.busy || blinked > 0)));
      const follow = (rate: number) => (calm ? 1 : 1 - Math.exp((-gap / 1000) * rate));

      // Between worlds, the picture blinks. It stays shut until the next one is ready.
      const room = stage?.getBoundingClientRect();
      const inside = !!room && room.top <= innerHeight / 2 && room.bottom > innerHeight * 0.7;
      const { show } = journey;
      const next = inside ? show.name : "valley";
      if (show.name !== asked) {
        asked = show.name;
        fill();
      }
      if (next !== here && !blinked) blinked = time;
      const blink = blinked ? (time - blinked) / BLINK : 1;
      if (blinked && (calm || blink >= 0.5)) {
        if (next === "valley" || !show.scene || built.has(next) || failed.has(next)) {
          if (here !== next) since = time;
          here = next;
          scene = inside && built.has(here) ? show.scene : undefined;
          reach = 0;
          box.toggleAttribute("data-inside", inside);
          // A project without a world has a picture instead.
          box.toggleAttribute("data-still", inside && !scene);
        } else blinked = time - BLINK / 2;
      }
      if (blink >= 1 || (calm && here === next)) blinked = 0;
      const open = blinked ? Math.abs(Math.min(1, (time - blinked) / BLINK) * 2 - 1) ** 1.6 : 1;
      lidsRef.current?.parentElement?.toggleAttribute("data-shut", open < 1);
      if (open < 1) lidsRef.current?.setAttribute("d", `M-10-10H110V110H-10ZM-40 50Q50 ${50 - 165 * open} 140 50Q50 ${50 + 165 * open}-40 50Z`);

      mouse.x = mix(mouse.x, aim.x, follow(3));
      mouse.y = mix(mouse.y, aim.y, follow(3));
      let laid = 0;
      if (scene && room) {
        const t = calm ? 1e3 : (time - since) / 1000;
        // Scrolling away lets go of whatever is being played with.
        const near = Math.min(clamp((room.bottom / innerHeight - 0.62) / 0.3), clamp(1 - (room.top / innerHeight - 0.08) / 0.3));
        const aimed = show.play ? 1 : 0;
        reach = calm ? aimed : clamp(reach + Math.sign(aimed - reach) * Math.min(Math.abs(aimed - reach), gap / 1000 / REACH));
        const play = smooth(0, 1, reach) * near;
        const past = smooth(0, SETTLE * 0.65, t), rest = smooth(SETTLE * 0.3, SETTLE, t);
        const [a, b, c, d] = scene.poses;
        const [ex, ey, ez, lx, ly, lz, fov, lay] = c.map((_, i) => mix(mix(mix(a[i], b[i], past), c[i], rest), d[i], play));
        const [r0, r1, r2, r3] = scene.road;
        const go = mix(mix(r0, r1, smooth(0, SETTLE, t)) + (r2 - r1) * (1 - Math.exp(-Math.max(0, t - SETTLE * 0.7) / 9)), r3, play);
        world.drawPlace(here, { go, eye: [ex, ey, ez], look: [lx, ly, lz], fov, play: lay }, { time: time / 1000, mouse, calm });
        laid = smooth(0.85, 1, lay);
      }
      journey.quiet = laid > 0.5 || (inside && show.play);
      journey.pick = here === "chess" && laid > 0.9 ? world.pick : null;
      const over = scene && LAID[here];
      const flat = over ? stage?.querySelector<HTMLElement>(over) : null;
      if (flat) {
        flat.style.opacity = String(laid);
        flat.toggleAttribute("data-laid", laid > 0.9);
        flat.style.pointerEvents = laid > 0.9 ? "" : "none";
        const matrix = laid && world.overlay(here, flat.offsetWidth, flat.offsetHeight);
        if (matrix) flat.style.transform = `matrix3d(${matrix.map((v) => v.toFixed(7)).join()})`;
      }
      if (here !== "valley") {
        for (const shade of [leftRef.current, rightRef.current]) if (shade) shade.style.opacity = "0";
        s = light = -1;
        if (!calm) request();
        return;
      }
      const [target] = between(road, scrollY, false);
      s = s < 0 ? target : mix(s, target, follow(6));
      light = light < 0 ? s : mix(light, s, follow(9));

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
    journey.redraw = request;

    // Worlds are built one at a time while something else is being looked at, nearest first. Ones further along the film
    // wait until you get closer, so more projects don't make the page heavier.
    const fill = async () => {
      if (filling || !world) return;
      filling = journey.busy = true;
      for (;;) {
        const name = journey.show.near.find((n) => !built.has(n) && !failed.has(n));
        if (!name || gone) break;
        try {
          await world.open(name);
          built.add(name);
          box.toggleAttribute(name === "gaze" ? "data-gaze-world" : `data-${name}`, true);
        } catch (error) {
          failed.add(name);
          console.warn(`The ${name} world didn't load`, error);
        }
        request();
      }
      filling = false;
      if (!gone) journey.busy = false;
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
      world?.recolour();
      setTimeout(request, 400);
    });
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", request, { passive: true });

    build(canvas).then((made) => {
      if (gone || !made) return;
      world = made;
      world.recolour();
      measure();
      // With reduced motion frames are only drawn when something changes, so there's no pace to keep.
      if (!calm) pace = createPace(made.levels, 1, made.sharp);
      journey.on = true;
      box.dataset.on = "";
      request();
      fill();
    });

    return () => {
      gone = true;
      journey.on = journey.busy = false;
      journey.pick = null;
      journey.quiet = false;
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
      <svg className="lids" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path ref={lidsRef} fillRule="evenodd" /></svg>
      <div ref={leftRef} className="shade left" />
      <div ref={rightRef} className="shade right" />
      <div className="story">{children}</div>
    </div>
  );
}
