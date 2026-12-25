"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import Drive from "./Drive";

// hour, light on the land, strength of that light, glow at the horizon
const LIGHT: [number, [number, number, number], number, number][] = [
  [5, [24, 34, 92], 0.86, 0.1],
  [6.5, [255, 150, 110], 0.62, 0.55],
  [9, [255, 240, 220], 0.15, 0],
  [15, [255, 244, 226], 0.1, 0],
  [18, [255, 128, 62], 0.68, 0.6],
  [20, [16, 22, 70], 0.9, 0.08],
];

function lightAt(hour: number) {
  const next = Math.max(1, LIGHT.findIndex(([h]) => h >= hour));
  const [h0, c0, s0, g0] = LIGHT[next - 1];
  const [h1, c1, s1, g1] = LIGHT[next];
  const t = (hour - h0) / (h1 - h0);
  return {
    colour: `rgb(${c0.map((c, i) => Math.round(c + (c1[i] - c) * t)).join(" ")})`,
    strength: s0 + (s1 - s0) * t,
    glow: g0 + (g1 - g0) * t,
  };
}

export default function Mountain({ children }: { children: ReactNode }) {
  const [hour, setHour] = useState(12);
  const { colour, strength, glow } = lightAt(hour);
  const time = `${Math.floor(hour)}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

  return (
    <article className="karakoram black" data-gaze="Karakoram Trails">
      <div className="mountain">
        <div className="photo">
          <div className="scene">
            <Image src="/images/passu-cones.jpg" alt="The road to the Passu Cones, rock spires half hidden in cloud" fill sizes="max(100vw, 100vh)" />
            <span className="behind" aria-hidden="true">KARAKORAM</span>
            {/* The same photo without its sky, so the clouds and peaks cover the word. */}
            <Image className="front" src="/images/passu-front.webp" alt="" width={2000} height={1200} sizes="max(100vw, 100vh)" />
          </div>
          <i style={{ background: colour, opacity: strength, mixBlendMode: "multiply" }} />
          <i style={{ background: `radial-gradient(ellipse at 50% 45%, ${colour}, transparent 65%)`, opacity: glow, mixBlendMode: "screen" }} />
          <i className="ground" />
        </div>
        <div className="wrap">
          <div className="about">{children}</div>
          <label className="slider">
            <span>Time of day</span>
            <input type="range" min="5" max="20" step="0.25" value={hour} aria-valuetext={time} onChange={(e) => setHour(Number(e.target.value))} />
            <output>{time}</output>
          </label>
        </div>
      </div>
      <Drive />
    </article>
  );
}
