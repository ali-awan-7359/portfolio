"use client";

import { useSyncExternalStore } from "react";
import { irisColour, IRISES } from "@/lib/iris";

export default function IrisPicker() {
  const chosen = useSyncExternalStore(irisColour.subscribe, irisColour.get, irisColour.getServer);
  return (
    <div className="irises" role="group" aria-label="Colour">
      {IRISES.map((iris, i) => (
        <button key={iris.name} type="button" aria-label={iris.name} aria-pressed={chosen === i} onClick={() => irisColour.choose(i)}>
          <span style={{ background: `radial-gradient(circle at 35% 30%, #fff, ${iris.light} 28%, ${iris.deep} 110%)` }} />
        </button>
      ))}
    </div>
  );
}
