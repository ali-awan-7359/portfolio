"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { clamp, mix, smooth } from "@/journey/route";
import { journey } from "@/journey/state";
import type { Shot, World } from "@/journey/world";
import { irisColour } from "@/lib/iris";
import { createPace } from "@/lib/pace";

/** The other worlds, in the order they're built, and the flat element that's laid over each. */
const PLACES = [["chess", ".chess .puzzle"], ["gaze", ".gaze-world .read"], ["steps", ""], ["openings", ""], ["dyslexia", ""], ["karakoram", ""]] as const;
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
 * Elements with data-world belong to another world, with its own shots, and a blink takes you there.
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
    let world: World | null = null;
    let gone = false, frame = 0, last = 0;
    let pace: ReturnType<typeof createPace> | null = null;
    let s = -1, light = -1, end = 0, wide = 1;
    type Track = { road: Key[]; shots: Key[] };
    let tracks: Record<string, Track> = {};
    let places: { y: number; world: string }[] = [];
    let here = "valley", blinked = 0, go = NaN;
    const ready = new Set(["valley"]), failed = new Set<string>();
    const flats = PLACES.map(([name, selector]) => ({ name, flat: selector ? box.querySelector<HTMLElement>(selector) : null }));
    const aim = { x: 0, y: 0 }, mouse = { x: 0, y: 0 };

    const measure = () => {
      tracks = {};
      places = [];
      parts.forEach((part, i) => {
        const top = part.getBoundingClientRect().top + scrollY - innerHeight / 2;
        const height = part.offsetHeight;
        const [from, to] = (part.dataset.road ?? "0 0").split(" ").map(Number);
        const given = (part.dataset.shot ?? "").split(" ").map(Number);
        const shot = Array.from({ length: 10 }, (_, k) => given[k] ?? 0);
        shot[9] = Number(part.dataset.play ?? 0);
        const place = part.dataset.world ?? "valley";
        const { road, shots } = (tracks[place] ??= { road: [], shots: [] });
        if (places.at(-1)?.world !== place) places.push({ y: i ? top : -Infinity, world: place });
        const hold = Math.min(height * 0.4, innerHeight * 0.45);
        // With reduced motion the camera cuts from place to place instead of travelling.
        const middle = (from + to) / 2;
        road.push({ y: i ? top : 0, values: [calm ? middle : from] }, { y: top + height - 1, values: [calm ? middle : to] });
        shots.push({ y: top + hold, values: shot }, { y: top + height - hold, values: shot });
      });
    };

    const draw = (time: number) => {
      frame = 0;
      if (!world || !tracks.valley) return;
      const gap = Math.min(time - last, 100);
      last = time;
      if (pace) world.setLevel((journey.level = pace.tick(time, journey.busy || blinked > 0)));
      const follow = (rate: number) => (calm ? 1 : 1 - Math.exp((-gap / 1000) * rate));

      // Between worlds, the picture blinks. It stays shut until the next one is ready.
      const wanted = places.findLast((p) => p.y <= scrollY)?.world ?? "valley";
      const next = failed.has(wanted) ? "valley" : wanted;
      if (next !== here && !blinked) blinked = time;
      const blink = blinked ? (time - blinked) / BLINK : 1;
      if (blinked && (calm || blink >= 0.5)) {
        if (ready.has(next)) here = next;
        else blinked = time - BLINK / 2;
      }
      if (blink >= 1 || (calm && here === next)) blinked = 0;
      const open = blinked ? Math.abs(Math.min(1, (time - blinked) / BLINK) * 2 - 1) ** 1.6 : 1;
      lidsRef.current?.parentElement?.toggleAttribute("data-shut", open < 1);
      if (open < 1) lidsRef.current?.setAttribute("d", `M-10-10H110V110H-10ZM-40 50Q50 ${50 - 165 * open} 140 50Q50 ${50 + 165 * open}-40 50Z`);

      mouse.x = mix(mouse.x, aim.x, follow(3));
      mouse.y = mix(mouse.y, aim.y, follow(3));
      const track = here === "valley" ? null : tracks[here];
      let laid = 0;
      if (track) {
        const [ex, ey, ez, lx, ly, lz, fov, left, right, play] = between(track.shots, scrollY, true);
        const [spot] = between(track.road, scrollY, false);
        go = Number.isNaN(go) ? spot : mix(go, spot, follow(5));
        world.drawPlace(here, { go, eye: [ex, ey, ez], look: [lx, ly, lz], fov, play }, { time: time / 1000, mouse, calm });
        laid = smooth(0.85, 1, play);
        if (leftRef.current) leftRef.current.style.opacity = String(left);
        if (rightRef.current) rightRef.current.style.opacity = String(right);
      }
      journey.quiet = laid > 0.5;
      journey.pick = here === "chess" && laid > 0.9 ? world.pick : null;
      for (const { name, flat } of flats) {
        if (!flat || !ready.has(name)) continue;
        const shown = name === here ? laid : 0;
        flat.style.opacity = String(shown);
        flat.toggleAttribute("data-laid", shown > 0.9);
        flat.style.pointerEvents = shown > 0.9 ? "" : "none";
        const matrix = shown && world.overlay(name, flat.offsetWidth, flat.offsetHeight);
        if (matrix) flat.style.transform = `matrix3d(${matrix.map((v) => v.toFixed(7)).join()})`;
      }
      if (track) {
        s = light = -1;
        if (!calm) request();
        return;
      }
      go = NaN;
      const { road, shots } = tracks.valley;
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
      journey.on = journey.busy = true;
      box.dataset.on = "";
      request();
      // The other worlds are built while this one is being looked at.
      return PLACES.reduce((before, [name]) => before.then(async () => {
        if (gone) return;
        try {
          await made.open(name);
          ready.add(name);
          box.toggleAttribute(name === "gaze" ? "data-gaze-world" : `data-${name}`, true);
        } catch (error) {
          failed.add(name);
          console.warn(`The ${name} world didn't load`, error);
        }
        request();
      }), Promise.resolve()).then(() => {
        if (!gone) journey.busy = false;
      });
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
