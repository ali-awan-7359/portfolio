"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { clamp, mix, smooth } from "@/journey/route";
import { journey } from "@/journey/state";
import type { Teaser as World } from "@/journey/teaser";
import { lightAt } from "@/lib/daylight";
import { createPace } from "@/lib/pace";

// How far down the section, how far along the road, where the camera is and looks from the car, and how wide it sees.
const SHOTS: number[][] = [
  [0, 4, 3, 8.5, 25, -4, 19, -60, 54],
  [0.3, 62, -7, 4, 17, 5, 11, -40, 56],
  [0.55, 118, 9, 3.2, 12, -16, 9, -40, 54],
  [0.78, 178, 16, 10, 34, -30, 17, -60, 56],
  [1, 214, 6, 40, 62, -14, 20, -60, 56],
];
const shotAt = (t: number) => {
  const next = Math.max(1, SHOTS.findIndex(([at]) => at >= t));
  const a = SHOTS[next - 1], b = SHOTS[next];
  const straight = (t - a[0]) / (b[0] - a[0]), eased = smooth(a[0], b[0], t);
  return a.map((value, i) => mix(value, b[i], i < 2 ? straight : eased));
};

// Next keeps a page alive after you leave it, so its world is kept too.
const worlds = new WeakMap<HTMLCanvasElement, Promise<World | null>>();
const build = (canvas: HTMLCanvasElement) => {
  const made = worlds.get(canvas) ?? import("@/journey/teaser").then(({ createTeaser }) => createTeaser(canvas)).catch(() => null);
  worlds.set(canvas, made);
  return made;
};

/** A few hundred meters of the Karakoram drive. It stops before the best part, which is on the real site. */
export default function Teaser({ text, href }: { text: string; href: string }) {
  const root = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [hour, setHour] = useState(16.5);
  const { colour, strength, glow } = lightAt(hour);
  const time = `${Math.floor(hour)}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

  useEffect(() => {
    const section = root.current, canvas = canvasRef.current, end = endRef.current, foot = footRef.current;
    if (!section || !canvas || !end || !foot) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const aim = { x: 0, y: 0 }, mouse = { x: 0, y: 0 };
    let world: World | null = null, pace: ReturnType<typeof createPace> | null = null;
    let gone = false, frame = 0, last = 0, t = -1, onScreen = false;

    const draw = (now: number) => {
      frame = 0;
      const gap = Math.min(now - last, 100) / 1000;
      // Without the 3D nothing runs between scrolls, so there is nothing to ease.
      const follow = (rate: number) => (calm || !world ? 1 : 1 - Math.exp(-gap * rate));
      last = now;
      const aimed = clamp(-section.getBoundingClientRect().top / Math.max(1, section.offsetHeight - innerHeight));
      t = t < 0 ? aimed : mix(t, aimed, follow(6));
      const over = smooth(0.74, 0.9, t);
      end.style.opacity = String(over);
      end.style.visibility = over > 0.01 ? "visible" : "hidden";
      foot.style.opacity = String(1 - over);
      foot.style.visibility = over < 0.99 ? "visible" : "hidden";
      if (!world) return;
      if (pace) world.setLevel(pace.tick(now, false));
      mouse.x = mix(mouse.x, aim.x, follow(3));
      mouse.y = mix(mouse.y, aim.y, follow(3));
      // With reduced motion the car stays where it is.
      const [, go, ex, ey, ez, lx, ly, lz, fov] = shotAt(calm ? 0 : t);
      world.draw({ go, eye: [ex, ey, ez], look: [lx, ly, lz], fov, play: 0 }, { time: now / 1000, mouse, calm });
      if (onScreen && !calm) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    // The home page has a sun of its own, so this one is handed back on the way out.
    const before = journey.hour;
    journey.hour = Number(inputRef.current?.value ?? before);
    journey.redraw = request;

    const onMove = (e: PointerEvent) => {
      if (calm || e.pointerType !== "mouse") return;
      aim.x = (e.clientX / innerWidth) * 2 - 1;
      aim.y = (e.clientY / innerHeight) * 2 - 1;
    };
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) request();
    });
    seen.observe(section);
    const resize = new ResizeObserver(request);
    resize.observe(canvas);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", request, { passive: true });

    build(canvas).then((made) => {
      if (gone || !made) return;
      world = made;
      if (!calm) pace = createPace(made.levels, 1, made.sharp);
      section.dataset.on = "";
      request();
    });

    return () => {
      gone = true;
      journey.hour = before;
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", request);
    };
  }, []);

  return (
    <section ref={root} className="teaser black" aria-label="A stretch of the drive" data-gaze="Karakoram Trails">
      <div className="teaser-pin">
        <div className="photo">
          <div className="scene">
            <Image src="/images/karakoram-sky.webp" alt="" fill sizes="max(100vw, 100vh)" />
            <span className="behind" aria-hidden="true">KARAKORAM</span>
            {/* The rest of the picture without its sky, so the mountain covers the word. */}
            <Image className="front" src="/images/karakoram-front.webp" alt="A car on a road winding towards Nanga Parbat, from the 3D drive" width={2000} height={2000} sizes="max(100vw, 100vh)" />
          </div>
          <i style={{ background: colour, opacity: strength, mixBlendMode: "multiply" }} />
          <i style={{ background: `radial-gradient(ellipse at 50% 45%, ${colour}, transparent 65%)`, opacity: glow, mixBlendMode: "screen" }} />
        </div>
        <canvas ref={canvasRef} aria-hidden="true" />
        <div ref={footRef} className="teaser-foot">
          <div className="wrap">
            <p>{text}</p>
            <label className="slider">
              <span>Move the sun</span>
              <input
                ref={inputRef} type="range" min="5" max="22" step="0.25" value={hour} aria-valuetext={time}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setHour(next);
                  journey.hour = next;
                  journey.redraw();
                }}
              />
              <output>{time}</output>
            </label>
          </div>
        </div>
        <div ref={endRef} className="teaser-end">
          <h2>Up ahead, the road forks.</h2>
          <p>Which way would you go? The rest of the drive is on the real site.</p>
          <a className="button" href={href}>Keep driving</a>
        </div>
      </div>
    </section>
  );
}
