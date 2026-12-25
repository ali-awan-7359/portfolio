"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { journey } from "@/journey/state";
import { createLens, irisColour } from "@/lib/iris";

const OPENING = 1900;
const SNAP = 420;
const ease = (t: number) => 1 - (1 - t) ** 4;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export default function LensHero({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pupilRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const section = outer.current;
    const canvas = canvasRef.current;
    const text = pupilRef.current;
    const cue = cueRef.current;
    const stage = canvas?.parentElement;
    if (!section || !canvas || !stage || !text) return;
    const lens = createLens(canvas, "MUHAMMAD ALI AWAN  ·  FULL-STACK SOFTWARE ENGINEER");
    if (!lens) {
      canvas.hidden = true;
      return;
    }

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const born = performance.now();
    let snapAt = -Infinity;
    let frame = 0;
    let onScreen = true;
    let seenThrough = 0;
    const aim = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };

    const draw = (time: number) => {
      frame = 0;
      lens.setLevel(journey.level);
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

      // Scrolling moves through the glass until it swallows the screen.
      const base = text.offsetWidth / 2;
      const zoom = ((Math.hypot(w, cover * 2 - h) * 0.62) / base) ** (scroll ** 1.4);
      let open = calm ? 1 : 0.06 + 0.94 * ease(clamp((time - born - 150) / OPENING));
      // A click takes a picture: the blades snap in and out.
      const snap = (time - snapAt) / SNAP;
      if (!calm && snap < 1) open = Math.min(open, 0.12 + 0.88 * Math.abs(1 - 2 * snap) ** 1.5);

      // The valley waits on the other side of the glass.
      seenThrough += ((journey.on ? 1 : 0) - seenThrough) * (calm ? 1 : 0.035);
      journey.title = clamp((scroll - 0.3) / 0.25);
      lens.draw(
        {
          x: w / 2 + x,
          y: h / 2 + y,
          pupil: base * zoom,
          iris: 0,
          shineX: x * 4 * zoom,
          shineY: y * 4 * zoom,
          open,
          shade: 1 - scroll,
          turn: (calm ? 0 : (1 - open) * 1.4) - look.x * 0.22 - scroll * 0.9,
          hole: seenThrough * (0.52 + 0.48 * clamp((scroll - 0.12) / 0.3)),
        },
        calm,
      );
      text.style.transform = `translate(${x}px, ${y}px) scale(${1 + scroll * 0.25})`;
      text.style.opacity = String(1 - clamp((scroll - 0.22) / 0.25));
      if (cue) {
        const seen = 1 - clamp(scroll / 0.12);
        cue.style.opacity = String(seen);
        cue.style.visibility = seen ? "" : "hidden";
      }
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
    const press = () => {
      snapAt = performance.now();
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
    section.addEventListener("click", press);

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      unsubscribe();
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", request);
      section.removeEventListener("click", press);
    };
  }, []);

  /** Goes through the glass, to where the valley fills the screen. */
  const enter = () => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const section = outer.current;
    if (section) scrollTo({ top: section.offsetTop + section.offsetHeight - innerHeight, behavior: calm ? "instant" : "smooth" });
  };

  return (
    <section ref={outer} className="hero" data-road="0 25" data-shot="70 46 0 240 62 52 0">
      <div className="stage" data-gaze="Intro">
        <div className="css-lens" aria-hidden="true" />
        <canvas ref={canvasRef} aria-hidden="true" />
        <div ref={pupilRef} className="pupil">{children}</div>
        <button ref={cueRef} type="button" className="cue" onClick={enter}>
          <span>Scroll to <br />drive in</span>
          <svg viewBox="0 0 72 150" aria-hidden="true">
            <path className="cue-road" d="M0 0H72V150H0Z" />
            <path className="cue-edge" d="M5 0V150M67 0V150" />
            <path className="cue-dash" d="M36 -40V190" />
            <g className="cue-car">
              <path className="cue-beam" d="M26 70L12 136H60L46 70Z" />
              <rect x="22" y="18" width="28" height="54" rx="8" />
              <path className="cue-glass" d="M26 52H46L44 60H28ZM27 27H45V32H27Z" />
              <path className="cue-lamps" d="M25 70H31M41 70H47" />
            </g>
            <defs>
              <linearGradient id="cue-light" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity="0.75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            </defs>
          </svg>
        </button>
      </div>
    </section>
  );
}
