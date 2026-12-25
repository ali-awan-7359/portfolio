"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { journey } from "@/journey/state";
import { createIris, irisColour } from "@/lib/iris";

const OPENING = 1900;
const BLINK = 260;
const ease = (t: number) => 1 - (1 - t) ** 4;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export default function IrisHero({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pupilRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = outer.current;
    const canvas = canvasRef.current;
    const text = pupilRef.current;
    const stage = canvas?.parentElement;
    if (!section || !canvas || !stage || !text) return;
    const iris = createIris(canvas, true);
    if (!iris) {
      canvas.hidden = true;
      return;
    }

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const born = performance.now();
    let blinkAt = born + 7000;
    let frame = 0;
    let onScreen = true;
    let last = 0;
    let slowFrames = 0;
    let seenThrough = 0;
    const aim = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };

    const draw = (time: number) => {
      frame = 0;
      const gap = time - last;
      last = time;
      // Under about 40 frames a second, for a sustained stretch, means the GPU is struggling.
      if (gap < 500) slowFrames = gap > 25 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 15) {
        iris.lowerQuality();
        slowFrames = 0;
      }
      const w = canvas.clientWidth;
      // The canvas is taller than the stage on a phone, to cover the space the address bar leaves behind.
      const h = stage.clientHeight;
      const cover = canvas.clientHeight;
      const travel = Math.max(1, section.offsetHeight - h);
      const scroll = clamp(-section.getBoundingClientRect().top / travel);

      look.x += (aim.x - look.x) * 0.07;
      look.y += (aim.y - look.y) * 0.07;
      const settle = 1 - scroll;
      const x = look.x * w * 0.035 * settle;
      const y = look.y * h * 0.035 * settle;

      // Scrolling dilates the pupil until it swallows the screen.
      const base = text.offsetWidth / 2;
      const zoom = ((Math.hypot(w, cover * 2 - h) * 0.62) / base) ** (scroll ** 1.4);
      const breath = calm ? 1 : 1 + 0.012 * Math.sin(time / 900) + 0.008 * Math.sin(time / 370);

      let open = calm ? 1 : ease(clamp((time - born - 150) / OPENING));
      if (!calm && time > blinkAt) {
        const t = (time - blinkAt) / BLINK;
        if (t < 1) open = Math.min(open, Math.abs(1 - 2 * t));
        else blinkAt = time + 6000 + Math.random() * 7000;
      }

      // The valley waits on the other side of the pupil.
      seenThrough += ((journey.on ? 1 : 0) - seenThrough) * (calm ? 1 : 0.035);
      journey.title = clamp((scroll - 0.3) / 0.25);
      iris.draw(
        {
          x: w / 2 + x,
          y: h / 2 + y,
          pupil: base * zoom * breath,
          iris: Math.max(w * 0.46, h * 0.56, base * 1.7) * zoom,
          shineX: (-0.28 * w - x * 1.6) * zoom,
          shineY: (-0.27 * h - y * 1.6) * zoom,
          open,
          shade: 1 - scroll,
          hole: seenThrough * (0.52 + 0.48 * clamp((scroll - 0.12) / 0.3)),
        },
        calm,
      );
      text.style.transform = `translate(${x}px, ${y}px) scale(${1 + scroll * 0.25})`;
      text.style.opacity = String(1 - clamp((scroll - 0.22) / 0.25));
      if (onScreen && !calm) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (calm || e.pointerType !== "mouse") return;
      aim.x = (e.clientX / innerWidth) * 2 - 1;
      aim.y = (e.clientY / innerHeight) * 2 - 1;
    };
    const blink = () => {
      blinkAt = performance.now();
    };
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) request();
    });
    seen.observe(section);
    const resize = new ResizeObserver(request);
    resize.observe(canvas);
    const unsubscribe = irisColour.subscribe(request);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", request, { passive: true });
    section.addEventListener("click", blink);

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      unsubscribe();
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", request);
      section.removeEventListener("click", blink);
    };
  }, []);

  return (
    <section ref={outer} className="hero" data-road="0 25" data-shot="70 46 0 240 62 52 0">
      <div className="stage" data-gaze="Intro">
        <div className="css-iris" aria-hidden="true" />
        <canvas ref={canvasRef} aria-hidden="true" />
        <div ref={pupilRef} className="pupil">{children}</div>
      </div>
    </section>
  );
}
