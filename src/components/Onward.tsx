"use client";

import { useEffect, useRef, useState } from "react";
import RoadCar from "@/components/RoadCar";

/** How long to sit still on a stretch of road before the sign comes up. */
const IDLE = 2200;

/**
 * The sign that says there's more road. It names the next element with a data-next, and takes you there.
 * It stays up beside the projects, where the page looks finished, and otherwise comes up once you stop.
 * It keeps out of the way of anything still being read.
 */
export default function Onward() {
  const [name, setName] = useState("");
  const [up, setUp] = useState(false);
  const target = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const stages = [...document.querySelectorAll<HTMLElement>("[data-next]")];
    const projects = document.querySelector<HTMLElement>(".projects");
    const texts = [...document.querySelectorAll<HTMLElement>(".intro, .band, .hire, .write")];
    let frame = 0;
    let idle: ReturnType<typeof setTimeout>;

    const check = (still: boolean) => {
      const h = document.documentElement.clientHeight;
      const next = stages.find((stage) => stage.getBoundingClientRect().top > h * 0.25);
      target.current = next ?? null;
      if (next) setName(next.dataset.next ?? "");
      const stage = projects?.getBoundingClientRect();
      const pinned = !!stage && stage.top <= h * 0.1 && stage.bottom >= h * 0.98;
      const reading = texts.some((part) => {
        const { top, bottom } = part.getBoundingClientRect();
        return top < h * 0.8 && bottom > h * 1.02;
      });
      // The opening has a sign of its own.
      setUp(!!next && scrollY > h * 0.3 && (pinned || (still && !reading)));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        check(false);
      });
      clearTimeout(idle);
      idle = setTimeout(() => check(true), IDLE);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  const go = () => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (target.current) scrollTo({ top: target.current.getBoundingClientRect().top + scrollY, behavior: calm ? "instant" : "smooth" });
  };

  return (
    <button type="button" className="onward" data-up={up || undefined} onClick={go}>
      <RoadCar />
      <span><small>Keep scrolling</small> Next: {name}</span>
    </button>
  );
}
