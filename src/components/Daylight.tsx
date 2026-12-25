"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { along } from "@/journey/route";
import { journey } from "@/journey/state";
import { lightAt } from "@/lib/daylight";

// Hour of the day, and the place on the road that has that light.
const HOURS = [[5, 0], [7, 330], [12, 760], [16, 1330], [18, 1760], [19, 2010], [20, 2150], [22, 2400]] as const;

/** Moves the sun over the valley behind the page. */
export default function Daylight() {
  const [hour, setHour] = useState(18.5);
  const { colour, strength, glow } = lightAt(hour);
  const ref = useRef<HTMLDivElement>(null);
  const time = `${Math.floor(hour)}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

  // Give the sun back once this part has scrolled away.
  useEffect(() => {
    if (!ref.current) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) journey.light = null;
    });
    seen.observe(ref.current);
    return () => {
      seen.disconnect();
      journey.light = null;
    };
  }, []);

  return (
    <div ref={ref} className="daylight">
      <div className="daylight-photo">
        <Image src="/images/passu-cones.jpg" alt="The road to the Passu Cones, rock spires half hidden in cloud" fill sizes="(max-width: 860px) 92vw, 640px" />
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
            journey.light = along(HOURS, next);
          }}
        />
        <output>{time}</output>
      </label>
    </div>
  );
}
