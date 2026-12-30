"use client";

import { useEffect, useRef } from "react";

/** Silent footage of the drive. It only loads and plays while it's on screen, and stays a picture for anyone who prefers less motion or data. */
export default function Clip({ name }: { name: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    const saving = "connection" in navigator && (navigator.connection as { saveData?: boolean }).saveData;
    if (!video || saving || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([entry]) => {
      // A browser may refuse to play, for instance on low battery. The picture is still there.
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    seen.observe(video);
    return () => {
      seen.disconnect();
      video.pause();
    };
  }, []);

  return (
    <video ref={ref} src={`/clips/${name}.mp4`} poster={`/clips/${name}.webp`} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
  );
}
