"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { lightAt } from "@/lib/daylight";
import Drive from "./Drive";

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
