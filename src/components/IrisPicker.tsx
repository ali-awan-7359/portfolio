"use client";

import { useSyncExternalStore } from "react";
import { irisColour, IRISES } from "@/lib/iris";

export default function IrisPicker() {
  const chosen = useSyncExternalStore(irisColour.subscribe, irisColour.get, irisColour.getServer);
  return (
    <div className="irises" role="group" aria-label="Eye colour">
      {IRISES.map((iris, i) => (
        <button key={iris.name} type="button" aria-label={`${iris.name} eyes`} aria-pressed={chosen === i} onClick={() => irisColour.choose(i)}>
          <span style={{ background: `radial-gradient(circle, #050505 32%, ${iris.inner} 36%, ${iris.light} 58%, ${iris.deep} 72%)` }} />
        </button>
      ))}
    </div>
  );
}
