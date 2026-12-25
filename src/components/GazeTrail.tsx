"use client";

import { useEffect, useRef } from "react";
import { journey } from "@/journey/state";
import { gaze, type Fixation } from "@/lib/gaze";
import { irisColour } from "@/lib/iris";

const MOVE = 44; // px the cursor may drift and still count as resting
const MIN_MS = 260;
const MAX_MS = 6000; // so a parked cursor doesn't swamp everything else
const TAIL = 7;

const radius = (ms: number) => Math.min(6 + Math.sqrt(ms) * 0.42, 32);

type Point = { x: number; y: number };

export default function GazeTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const sections = [...document.querySelectorAll<HTMLElement>("[data-gaze]")];
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pointer: Point | null = null;
    let current: { fixation: Fixation; since: number } | null = null;
    let demo: Fixation[] = [];
    let frame = 0;

    const locate = ({ x, y }: Point): Fixation | null => {
      for (const el of sections) {
        const box = el.getBoundingClientRect();
        if (y >= box.top && y < box.bottom) {
          return {
            section: el.dataset.gaze ?? "",
            fx: (x - box.left) / box.width,
            fy: (y - box.top) / box.height,
            ms: 0,
          };
        }
      }
      return null;
    };

    // Each section sets its own accent, so the trail stays visible on black and white.
    const inks = new Map<string, string>();
    const readInks = () => {
      for (const el of sections) inks.set(el.dataset.gaze ?? "", getComputedStyle(el).getPropertyValue("--gaze"));
    };
    readInks();
    // The Gaze demo draws its own heat, so the trail stays off it.
    const card = document.querySelector(".read");

    const place = (f: Fixation): Point => {
      const box = sections.find((el) => el.dataset.gaze === f.section)?.getBoundingClientRect();
      return box
        ? { x: box.left + f.fx * box.width, y: box.top + f.fy * box.height }
        : { x: -999, y: -999 };
    };

    const dwell = () => (current ? Math.min(performance.now() - current.since, MAX_MS) : 0);

    const draw = () => {
      frame = 0;
      const ratio = devicePixelRatio || 1;
      const width = innerWidth;
      const height = innerHeight;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const { fixations, visible } = gaze.get();
      // The board and the page you play with need the screen to themselves.
      if (!visible || journey.quiet) return;

      const live = current && dwell() >= MIN_MS ? [{ ...current.fixation, ms: dwell() }] : [];
      const all = fixations.length || live.length ? [...fixations, ...live] : demo;
      const first = Math.max(0, all.length - TAIL);
      const tail = all.slice(first);
      const points = tail.map(place);

      ctx.save();
      if (card) {
        const box = card.getBoundingClientRect();
        ctx.beginPath();
        ctx.rect(0, 0, width, height);
        ctx.rect(box.left, box.top, box.width, box.height);
        ctx.clip("evenodd");
      }
      ctx.lineWidth = 1.5;
      ctx.font = `500 13px ${getComputedStyle(document.body).fontFamily}`;
      points.forEach((p, i) => {
        const fade = all === demo ? 1 : (i + 1) / tail.length;
        const r = radius(tail[i].ms);
        const ink = inks.get(tail[i].section) ?? "#fff";
        const prev = points[i - 1];
        ctx.strokeStyle = ink;
        ctx.fillStyle = ink;
        // Only join pauses that share a screen, or scrolling would rule lines through the text.
        if (prev && prev.y > 0 && prev.y < height) {
          ctx.globalAlpha = 0.6 * fade;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.14 * fade;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = fade;
        ctx.stroke();
        // The number sits on the rim, clear of the text being read.
        ctx.fillText(String(first + i + 1), p.x + r * 0.75 + 4, p.y - r * 0.75 - 2);
      });
      ctx.restore();
    };
    const redraw = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const finish = () => {
      const ms = dwell();
      if (current && ms >= MIN_MS) gaze.add({ ...current.fixation, ms });
      current = null;
    };

    const look = (point: Point) => {
      if (current) {
        const at = place(current.fixation);
        if (Math.hypot(at.x - point.x, at.y - point.y) < MOVE) return;
      }
      finish();
      const fixation = locate(point);
      if (fixation) current = { fixation, since: performance.now() };
      redraw();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      look(pointer);
    };
    // Without a mouse, whatever is in the middle of the screen is being read.
    const onScroll = () => {
      look(pointer ?? { x: innerWidth / 2, y: innerHeight * 0.45 });
      redraw();
    };
    const onLeave = () => {
      finish();
      redraw();
    };
    const onVisibility = () => {
      if (document.hidden) onLeave();
    };

    // Until the visitor moves, show an example reading of the headline.
    const targets = [...document.querySelectorAll<HTMLElement>("[data-example]")];
    const timers = targets.map((el, i) =>
      setTimeout(() => {
        const box = el.getBoundingClientRect();
        const f = locate({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
        if (f) demo = [...demo, { ...f, ms: Number(el.dataset.example) }];
        redraw();
      }, calm ? 0 : 2100 + i * 420),
    );

    const tick = setInterval(() => {
      if (current && dwell() < MAX_MS) redraw();
    }, 60);
    const unsubscribe = gaze.subscribe(redraw);
    const forgetColour = irisColour.subscribe(() => {
      readInks();
      redraw();
    });
    const resize = new ResizeObserver(redraw);
    resize.observe(document.body);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", redraw);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      timers.forEach(clearTimeout);
      clearInterval(tick);
      cancelAnimationFrame(frame);
      unsubscribe();
      forgetColour();
      resize.disconnect();
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", redraw);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="gaze-canvas" aria-hidden="true" />;
}
