"use client";

import { useSyncExternalStore } from "react";
import { gaze } from "@/lib/gaze";

export default function TrailToggle() {
  const { visible } = useSyncExternalStore(gaze.subscribe, gaze.get, gaze.getServer);
  return (
    <button type="button" className="link" onClick={gaze.toggle}>
      {visible ? "Hide the trail" : "Show the trail"}
    </button>
  );
}
