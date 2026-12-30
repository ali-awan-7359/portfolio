"use client";

import { useSyncExternalStore } from "react";
import { gaze } from "@/lib/gaze";

const LANES = ["Intro", "4 Pawn Puzzle", "Gaze", "About me", "Experience", "Hiring", "Steps", "Chess Openings", "Dyslexia project", "Karakoram Trails", "Skills", "Contact"];
const LANE = 36;
const SHOWN = 60;

export default function ReadingReport() {
  const { fixations } = useSyncExternalStore(gaze.subscribe, gaze.get, gaze.getServer);
  const totals = LANES.map((lane) =>
    fixations.reduce((sum, f) => (f.section === lane ? sum + f.ms : sum), 0),
  );
  const most = Math.max(...totals);
  const seconds = Math.round(most / 1000);
  const recent = fixations.slice(-SHOWN);
  const step = 600 / Math.max(recent.length, 12);
  const points = recent.map((f, i) => ({
    x: (i + 0.5) * step,
    y: (LANES.indexOf(f.section) + 0.5) * LANE,
    r: Math.min(3 + Math.sqrt(f.ms) * 0.17, 15),
  }));

  return (
    <div className="report">
      <h2>How you read this page</h2>
      <p>
        {fixations.length > 1
          ? `You paused ${fixations.length} times, and longest on ${LANES[totals.indexOf(most)]}: about ${seconds} ${seconds === 1 ? "second" : "seconds"} in all.`
          : "Scroll around for a moment and your pauses will show up here."}{" "}
        This stays in your browser and is gone when you close the tab.
      </p>
      <div className="lanes">
        <ol style={{ gridAutoRows: LANE }}>
          {LANES.map((lane) => <li key={lane}>{lane}</li>)}
        </ol>
        <svg viewBox={`0 0 600 ${LANES.length * LANE}`} preserveAspectRatio="none" height={LANES.length * LANE} aria-hidden="true">
          {LANES.map((lane, i) => (
            <line key={lane} x2="600" y1={(i + 0.5) * LANE} y2={(i + 0.5) * LANE} stroke="currentColor" opacity=".25" vectorEffect="non-scaling-stroke" />
          ))}
          <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="var(--gaze)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {points.map((p, i) => (
            // A zero-length round-capped line stays circular when the chart stretches.
            <line key={i} x1={p.x} x2={p.x} y1={p.y} y2={p.y} stroke="var(--gaze)" strokeWidth={p.r * 2} strokeLinecap="round" strokeOpacity=".7" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>
      <button type="button" className="link" disabled={!fixations.length} onClick={gaze.clear}>Clear my trail</button>
    </div>
  );
}
