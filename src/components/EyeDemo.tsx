"use client";

import { useEffect, useRef, useState } from "react";
import { createIris, irisColour } from "@/lib/iris";

const LIDS = "M20 130 C110 20 290 20 380 130 C290 225 110 225 20 130 Z";
// The six points per eye that the face model reports
const LANDMARKS = [[20, 130], [135, 58], [265, 58], [380, 130], [265, 195], [135, 195]];
const clamp = (n: number) => Math.max(-1, Math.min(1, n));

export default function EyeDemo() {
  const ref = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [side, setSide] = useState("CENTER");
  const [shut, setShut] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const iris = canvas && createIris(canvas);
    const aim = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    let frame = 0;

    const draw = () => {
      frame = 0;
      if (!canvas || !iris) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      look.x += (aim.x - look.x) * 0.16;
      look.y += (aim.y - look.y) * 0.16;
      const moving = iris.draw({
        x: w / 2 + look.x * w * 0.24,
        y: h * 0.485 + look.y * h * 0.13,
        pupil: w * (0.085 - 0.02 * Math.abs(look.x)),
        iris: w * 0.205,
        shineX: -w * 0.075,
        shineY: -w * 0.085,
        open: 2,
        shade: 1,
      });
      if (moving || Math.hypot(aim.x - look.x, aim.y - look.y) > 0.002) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const follow = (e: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box || box.bottom < 0 || box.top > innerHeight) return;
      aim.x = clamp((e.clientX - box.left - box.width / 2) / (box.width * 0.6));
      aim.y = clamp((e.clientY - box.top - box.height / 2) / box.height);
      setSide(aim.x < -0.3 ? "LEFT" : aim.x > 0.3 ? "RIGHT" : "CENTER");
      request();
    };
    const open = () => setShut(false);
    const resize = new ResizeObserver(request);
    if (canvas) resize.observe(canvas);
    const unsubscribe = irisColour.subscribe(request);
    addEventListener("pointermove", follow, { passive: true });
    addEventListener("pointerdown", follow, { passive: true });
    addEventListener("pointerup", open);
    addEventListener("pointercancel", open);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      unsubscribe();
      removeEventListener("pointermove", follow);
      removeEventListener("pointerdown", follow);
      removeEventListener("pointerup", open);
      removeEventListener("pointercancel", open);
    };
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      className={shut ? "eye shut" : "eye"}
      aria-label="An eye that follows your cursor. Press and hold to make it blink."
      onPointerDown={() => setShut(true)}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && setShut(true)}
      onKeyUp={() => setShut(false)}
      onBlur={() => setShut(false)}
    >
      <span className="eyeball">
        <canvas ref={canvasRef} aria-hidden="true" />
        <svg viewBox="0 0 400 260" aria-hidden="true">
          {shut ? (
            <path d="M20 130 C110 212 290 212 380 130" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          ) : (
            <>
              <path d={LIDS} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <polygon points={LANDMARKS.join(" ")} fill="none" stroke="var(--gaze)" strokeWidth="1" strokeDasharray="4 4" />
              {LANDMARKS.map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#fff" stroke="var(--gaze)" strokeWidth="2.5" />
              ))}
            </>
          )}
        </svg>
      </span>
      <span className="reading">{shut ? "BLINKING" : side}</span>
    </button>
  );
}
