"use client";

import { useState } from "react";

// hour, sky top, sky horizon, how dark the land is
const SKY: [number, string, string, number][] = [
  [4, "#141b45", "#3b4680", 0.7],
  [6, "#5d7fc4", "#ffb38a", 0.35],
  [9, "#3f97e0", "#cdeafc", 0],
  [16, "#3f97e0", "#d9eefa", 0],
  [18.5, "#54559e", "#ff9562", 0.3],
  [21, "#10163a", "#2f3870", 0.7],
];

function mix(a: string, b: string, t: number) {
  const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t)).join(" ")})`;
}

function skyAt(hour: number) {
  const next = Math.max(1, SKY.findIndex(([h]) => h >= hour));
  const [h0, top0, low0, dark0] = SKY[next - 1];
  const [h1, top1, low1, dark1] = SKY[next];
  const t = (hour - h0) / (h1 - h0);
  return { top: mix(top0, top1, t), low: mix(low0, low1, t), dark: dark0 + (dark1 - dark0) * t };
}

export default function MountainDemo() {
  const [hour, setHour] = useState(8);
  const { top, low, dark } = skyAt(hour);
  const day = (hour - 5) / 14.5;
  const sunX = 60 + day * 480;
  const sunY = 330 - Math.sin(day * Math.PI) * 275;
  const time = `${Math.floor(hour)}:${hour % 1 ? "30" : "00"}`;

  return (
    <div className="mountain">
      <svg viewBox="0 0 600 400" role="img" aria-label={`The Passu Cones at ${time}`}>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor={top} />
          <stop offset=".8" stopColor={low} />
        </linearGradient>
        <rect width="600" height="400" fill="url(#sky)" />
        <g fill="#fff" opacity={Math.max(0, (dark - 0.4) * 3)}>
          {[[50, 40], [130, 85], [215, 30], [300, 70], [372, 25], [455, 60], [530, 30], [572, 95]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="1.8" />
          ))}
        </g>
        <circle cx={sunX} cy={sunY} r="24" fill="#fff3c4" />
        <path d="M0 230 L70 165 L120 200 L190 135 L260 205 L350 150 L420 190 L510 120 L600 200 V400 H0Z" fill="#9fb0c9" />
        <path d="M0 300 L36 232 L58 258 L104 160 L128 205 L150 178 L186 232 L226 112 L250 168 L268 138 L306 214 L340 128 L362 180 L384 150 L424 236 L462 172 L488 214 L516 186 L600 296 V400 H0Z" fill="#a8704f" />
        <path d="M104 160 L128 205 L118 300 L98 250Z M150 178 L186 232 L176 310 L152 250Z M226 112 L250 168 L262 300 L226 230Z M268 138 L306 214 L304 310 L276 240Z M340 128 L362 180 L370 300 L338 230Z M384 150 L424 236 L420 310 L388 240Z M462 172 L488 214 L494 310 L462 250Z M516 186 L600 296 V330 L530 270Z" fill="#744634" />
        <path d="M226 112 L212 154 L222 147 L230 160 L238 141Z M340 128 L328 160 L338 153 L346 166 L351 154Z M104 160 L92 186 L102 180 L110 188 L113 177Z M462 172 L450 193 L461 188 L470 196 L473 190Z" fill="#fff" />
        <path d="M0 318 C130 286 250 330 380 306 S540 300 600 316 V400 H0Z" fill="#6f7a4a" />
        <path d="M250 400 C262 366 330 352 318 334 C312 324 292 320 296 311 L302 311 C304 319 340 322 344 336 C350 356 350 372 372 400Z" fill="#3b3a3c" />
        <path d="M310 396 C314 372 338 354 330 336" fill="none" stroke="#ffdf4d" strokeWidth="2.5" strokeDasharray="11 9" />
        <path d="M0 230 L70 165 L104 160 L190 135 L226 112 L268 138 L340 128 L384 150 L510 120 L600 200 V400 H0Z" fill="#0c1233" opacity={dark} />
      </svg>
      <label className="slider">
        <span>Time of day</span>
        <input type="range" min="5" max="20" step="0.5" value={hour} aria-valuetext={time} onChange={(e) => setHour(Number(e.target.value))} />
        <output>{time}</output>
      </label>
    </div>
  );
}
