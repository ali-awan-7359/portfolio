"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Stays on screen, and turns solid once it's no longer over the top of the page. */
export default function StickyBar({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const check = () => setScrolled(scrollY > 40);
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, []);

  // While a page change plays, the browser shows a picture of the page and clicks miss the links.
  useEffect(() => {
    const rescue = (e: MouseEvent) => {
      if (e.target !== document.body && e.target !== document.documentElement) return;
      const link = [...(bar.current?.querySelectorAll("a") ?? [])].find((a) => {
        const box = a.getBoundingClientRect();
        return e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      });
      link?.click();
    };
    addEventListener("click", rescue);
    return () => removeEventListener("click", rescue);
  }, []);

  return <header ref={bar} className="black" data-gaze-ignore="" data-scrolled={scrolled || undefined}>{children}</header>;
}
