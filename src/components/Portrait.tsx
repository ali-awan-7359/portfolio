"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";
import { irisColour, IRISES } from "@/lib/iris";

/** Ali, seen in the pupil of whichever eye the visitor picked. */
export default function Portrait() {
  const chosen = useSyncExternalStore(irisColour.subscribe, irisColour.get, irisColour.getServer);
  return (
    <div className="portrait">
      <Image src="/images/ali-awan.jpg" alt="Muhammad Ali Awan in a dark suit and sunglasses, looking to one side" width={900} height={900} sizes="(max-width: 860px) 60vw, 380px" />
      <Image className="ring" src={`/iris/${IRISES[chosen].name.toLowerCase()}.webp`} alt="" width={800} height={800} sizes="(max-width: 860px) 90vw, 560px" />
    </div>
  );
}
