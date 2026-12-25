"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { journey } from "@/journey/state";
import { blur, share } from "@/lib/heat";

const PARTS = [
  "You’re not reading this the way you think",
  "Your eyes don’t glide along a line. They jump, stop for about a quarter of a second, and jump again. You only take in words during the stops.",
  "A webcam can see those stops, but only roughly. So Gaze treats every one as a blur, as wide as its own error.",
  "Each paragraph gets its share of the blur. That’s why the one next to the one you’re on warms up a little too.",
];
/** Pixels per square of the heat grid */
const CELL = 8;
const PALE = [165, 218, 187];
const DEEP = [27, 102, 76];

type Stop = { x: number; y: number; ms: number };

/** Where an example reader's eyes stop: a few times per line, a little unevenly. */
function stopsIn(parts: HTMLElement[], page: DOMRect, scale: number): Stop[] {
  const stops: Stop[] = [];
  for (const part of parts) {
    const range = document.createRange();
    range.selectNodeContents(part);
    for (const line of range.getClientRects()) {
      const count = Math.max(1, Math.round((line.width * scale) / 105));
      for (let i = 0; i < count; i++) {
        const uneven = Math.sin(stops.length * 12.9898) * 0.5 + 0.5;
        stops.push({
          x: (line.left - page.left + ((i + 0.25 + uneven * 0.5) / count) * line.width) * scale,
          y: (line.top - page.top + line.height / 2) * scale,
          ms: 170 + uneven * 210,
        });
      }
    }
  }
  return stops;
}

export default function GazeDemo() {
  const pageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const controls = useRef<{ off: number; redraw: () => void; example: () => void }>(null);
  const [off, setOff] = useState(50);
  const [example, setExample] = useState(true);
  const [times, setTimes] = useState(() => PARTS.map(() => 0));
  const most = Math.max(...times, 1200);

  useEffect(() => {
    const page = pageRef.current;
    const canvas = canvasRef.current;
    const dot = dotRef.current;
    const context = canvas?.getContext("2d");
    if (!page || !canvas || !dot || !context) return;
    const parts = [...page.querySelectorAll<HTMLElement>("[data-part]")];
    const stage = page.closest(".scene-stage");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let heat = new Float32Array(0);
    let stops: Stop[] = [];
    let at = 0;
    let spent = 0;
    let auto = true;
    let hand: { x: number; y: number; moved: number } | null = null;
    let visible = false;
    let frame = 0;
    let last = 0;
    let drawn = 0;

    const look = (x: number, y: number, ms: number) => {
      const column = Math.floor(x / CELL);
      const row = Math.floor(y / CELL);
      if (column >= 0 && column < w && row >= 0 && row < h) heat[row * w + column] += ms;
    };

    const draw = () => {
      if (!w || !h) return;
      // The average miss of a round blur is about 1.25 times its sigma.
      const sigma = (controls.current?.off ?? 50) / 1.2533;
      const out = blur(heat, w, h, sigma / CELL);
      // One short look shouldn't already be as dark as it gets.
      let max = 700 / (2 * Math.PI * (sigma / CELL) ** 2);
      for (const v of out) if (v > max) max = v;
      const image = context.createImageData(w, h);
      const warm = new Float32Array(out.length);
      out.forEach((v, i) => {
        const level = (v / max) ** 0.7;
        warm[i] = level;
        const deep = Math.max(0, level * 1.5 - 0.5);
        for (let c = 0; c < 3; c++) image.data[i * 4 + c] = PALE[c] + (DEEP[c] - PALE[c]) * deep;
        image.data[i * 4 + 3] = Math.min(1, level * 2) * (0.6 + 0.15 * deep) * 255;
      });
      context.putImageData(image, 0, 0);

      // Only the copy on the home page has a giant one to share its warmth with.
      if (stage) {
        journey.heat = { warm, w, h };
        journey.redraw();
      }
      const boxes = parts.map((p) => ({ x: p.offsetLeft, y: p.offsetTop, w: p.offsetWidth, h: p.offsetHeight }));
      const totals = boxes.map(() => 0);
      heat.forEach((ms, i) => {
        if (!ms) return;
        const x = ((i % w) + 0.5) * CELL;
        const y = (Math.floor(i / w) + 0.5) * CELL;
        boxes.forEach((b, n) => (totals[n] += ms * share(x, y, b, sigma)));
      });
      setTimes(totals);
    };

    const clear = () => {
      heat.fill(0);
      at = spent = 0;
    };

    const measure = () => {
      const box = page.getBoundingClientRect();
      canvas.width = w = Math.ceil(page.offsetWidth / CELL);
      canvas.height = h = Math.ceil(page.offsetHeight / CELL);
      heat = new Float32Array(w * h);
      stops = stopsIn(parts, box, page.offsetWidth / box.width);
      at = spent = 0;
      // Without motion, show the finished example straight away.
      if (still && auto) stops.forEach((s) => look(s.x, s.y, s.ms));
      draw();
    };

    const tick = (now: number) => {
      frame = 0;
      const passed = Math.min(50, now - (last || now));
      last = now;
      if (auto) {
        const stop = stops[at];
        spent += passed;
        if (stop) {
          look(stop.x, stop.y, passed);
          dot.style.translate = `${stop.x}px ${stop.y}px`;
          if (spent >= stop.ms) {
            at++;
            spent = 0;
          }
        } else if (spent > 3500) clear();
      } else if (hand) look(hand.x, hand.y, passed);
      if (now - drawn > 60) {
        drawn = now;
        draw();
      }
      run();
    };
    const run = () => {
      // A cursor left lying there isn't reading any more.
      const reading = auto ? !still : hand && performance.now() - hand.moved < 4000;
      if (visible && reading) frame ||= requestAnimationFrame(tick);
      else last = 0;
    };

    const follow = (e: PointerEvent) => {
      if (auto) {
        auto = false;
        clear();
        setExample(false);
      }
      const box = page.getBoundingClientRect();
      // The page may be laid over a giant one, so turn screen pixels back into its own.
      const scale = page.offsetWidth / box.width;
      hand = { x: (e.clientX - box.left) * scale, y: (e.clientY - box.top) * scale, moved: performance.now() };
      run();
    };
    const leave = () => {
      hand = null;
    };

    controls.current = {
      off: controls.current?.off ?? 50,
      redraw: draw,
      example: () => {
        auto = true;
        hand = null;
        setExample(true);
        measure();
        run();
      },
    };

    const resize = new ResizeObserver(measure);
    resize.observe(page);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    seen.observe(stage ?? page);
    page.addEventListener("pointermove", follow);
    page.addEventListener("pointerdown", follow);
    page.addEventListener("pointerleave", leave);
    page.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      page.removeEventListener("pointermove", follow);
      page.removeEventListener("pointerdown", follow);
      page.removeEventListener("pointerleave", leave);
      page.removeEventListener("pointercancel", leave);
    };
  }, []);

  return (
    <div className="read white">
      <div ref={pageRef} className="read-page">
        <canvas ref={canvasRef} aria-hidden="true" />
        {PARTS.map((text, i) => (
          <Fragment key={text}>
            <p data-part>{text}</p>
            <p className="took">
              {(times[i] / 1000).toFixed(1)} s
              <i style={{ scale: `${times[i] / most} 1` }} />
            </p>
          </Fragment>
        ))}
        <span ref={dotRef} className="read-dot" hidden={!example} />
      </div>
      <label className="slider">
        <span>Webcam is off by</span>
        <input
          type="range" min="20" max="150" step="5" value={off} aria-valuetext={`${off} pixels`}
          onChange={(e) => {
            const next = Number(e.target.value);
            setOff(next);
            if (!controls.current) return;
            controls.current.off = next;
            controls.current.redraw();
          }}
        />
        <output>{off} px</output>
      </label>
      <p className="read-note">
        {example ? "That’s an example reader. Move your cursor or finger along the lines to take over." : "You’re the reader now."}{" "}
        {!example && <button type="button" className="link" onClick={() => controls.current?.example()}>Show the example</button>}
      </p>
    </div>
  );
}
