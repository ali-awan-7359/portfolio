"use client";

import Image from "next/image";
import { useState } from "react";
import { journey } from "@/journey/state";
import { lightAt } from "@/lib/daylight";

/** Moves the sun over the Karakoram world. Without 3D, it moves over a picture of it. */
export default function Daylight() {
  const [hour, setHour] = useState(journey.hour);
  const { colour, strength, glow } = lightAt(hour);
  const time = `${Math.floor(hour)}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

  return (
    <div className="daylight">
      <div className="daylight-photo">
        <Image src="/images/karakoram.webp" alt="A road winding towards Nanga Parbat, drawn in folded-paper 3D" fill sizes="(max-width: 860px) 92vw, 900px" />
        <i style={{ background: colour, opacity: strength, mixBlendMode: "multiply" }} />
        <i style={{ background: `radial-gradient(ellipse at 50% 45%, ${colour}, transparent 65%)`, opacity: glow, mixBlendMode: "screen" }} />
      </div>
      <label className="slider">
        <span>Move the sun</span>
        <input
          type="range" min="5" max="22" step="0.25" value={hour} aria-valuetext={time}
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
  );
}
