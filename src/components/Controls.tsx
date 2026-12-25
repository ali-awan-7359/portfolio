"use client";

import { useState, useSyncExternalStore } from "react";
import { gaze } from "@/lib/gaze";

const PAPERS = [
  ["Yellow", "#ffdf4d"],
  ["Blue", "#b8dcff"],
  ["Pink", "#ffc4d0"],
  ["White", "#ffffff"],
] as const;

export default function Controls() {
  const { visible } = useSyncExternalStore(gaze.subscribe, gaze.get, gaze.getServer);
  const [paper, setPaper] = useState("Yellow");

  return (
    <div className="controls">
      <div className="papers" role="group" aria-label="Paper colour">
        {PAPERS.map(([name, value]) => (
          <button
            key={name}
            type="button"
            aria-label={`${name} paper`}
            aria-pressed={paper === name}
            onClick={() => {
              setPaper(name);
              document.documentElement.style.setProperty("--paper", value);
            }}
          >
            <span style={{ background: value }} />
          </button>
        ))}
      </div>
      <button type="button" className="link" onClick={gaze.toggle}>
        {visible ? "Hide trail" : "Show trail"}
      </button>
    </div>
  );
}
