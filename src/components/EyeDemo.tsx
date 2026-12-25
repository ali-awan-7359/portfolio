"use client";

import { useEffect, useRef, useState } from "react";

const LIDS = "M20 130 C110 20 290 20 380 130 C290 225 110 225 20 130 Z";

export default function EyeDemo() {
  const ref = useRef<HTMLButtonElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [shut, setShut] = useState(false);

  useEffect(() => {
    const follow = (e: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box || box.bottom < 0 || box.top > innerHeight) return;
      const clamp = (n: number) => Math.max(-1, Math.min(1, n));
      setLook({
        x: clamp((e.clientX - box.left - box.width / 2) / (box.width * 0.6)),
        y: clamp((e.clientY - box.top - box.height / 2) / box.height),
      });
    };
    const open = () => setShut(false);
    addEventListener("pointermove", follow, { passive: true });
    addEventListener("pointerdown", follow, { passive: true });
    addEventListener("pointerup", open);
    addEventListener("pointercancel", open);
    return () => {
      removeEventListener("pointermove", follow);
      removeEventListener("pointerdown", follow);
      removeEventListener("pointerup", open);
      removeEventListener("pointercancel", open);
    };
  }, []);

  const reading = shut ? "BLINKING" : look.x < -0.3 ? "LEFT" : look.x > 0.3 ? "RIGHT" : "CENTER";

  return (
    <button
      ref={ref}
      type="button"
      className="eye"
      aria-label="An eye that follows your cursor. Press and hold to make it blink."
      onPointerDown={() => setShut(true)}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && setShut(true)}
      onKeyUp={() => setShut(false)}
      onBlur={() => setShut(false)}
    >
      <svg viewBox="0 0 400 260" aria-hidden="true">
        <clipPath id="lids"><path d={LIDS} /></clipPath>
        {shut ? (
          <path d="M20 130 C110 205 290 205 380 130 M75 168 l-14 24 M140 186 l-7 27 M200 191 v28 M260 186 l7 27 M325 168 l14 24" fill="none" stroke="#14130f" strokeWidth="6" strokeLinecap="round" />
        ) : (
          <>
            <path d={LIDS} fill="#fff" />
            <g clipPath="url(#lids)">
              <g transform={`translate(${200 + look.x * 95} ${125 + look.y * 34})`}>
                <circle r="62" fill="#8a4b22" />
                <circle r="62" fill="none" stroke="#4d260e" strokeWidth="8" />
                <circle r="28" fill="#14130f" />
                <circle cx="-17" cy="-20" r="10" fill="#fff" />
              </g>
              <path d="M20 130 C110 20 290 20 380 130 C290 48 110 48 20 130Z" fill="#14130f" opacity=".18" />
            </g>
            <path d={LIDS} fill="none" stroke="#14130f" strokeWidth="6" strokeLinejoin="round" />
            {/* The six landmarks per eye that the face model reports */}
            {[[20, 130], [135, 58], [265, 58], [380, 130], [265, 195], [135, 195]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="#1f3dff" />
            ))}
          </>
        )}
      </svg>
      <span className="reading">{reading}</span>
    </button>
  );
}
