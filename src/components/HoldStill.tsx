"use client";

import { useEffect, useRef, useState } from "react";
import { journey, SENTENCE, type Held } from "@/journey/state";

const times = (n: number) => (n === 0 ? "never went back" : n === 1 ? "went back once" : `went back ${n} times`);

/** A sentence whose letters drift until you look at them. In 3D the world draws it; without, it's drawn here. */
export default function HoldStill() {
  const [news, setNews] = useState<Held>({ held: 0, seconds: 0, back: 0 });
  const [still, setStill] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = ref.current?.parentElement;
    const { words } = journey;
    if (!stage) return;
    words.tell = setNews;
    let lift: ReturnType<typeof setTimeout>;
    const look = (e: PointerEvent) => {
      clearTimeout(lift);
      words.look = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 };
      // A tap counts as a good long look.
      if (e.pointerType !== "mouse") lift = setTimeout(() => (words.look = null), 900);
      journey.redraw();
    };
    const away = (e: PointerEvent) => {
      if (e.pointerType === "mouse") words.look = null;
    };
    stage.addEventListener("pointermove", look, { passive: true });
    stage.addEventListener("pointerdown", look, { passive: true });
    stage.addEventListener("pointerleave", away);
    return () => {
      clearTimeout(lift);
      words.look = null;
      words.tell = () => {};
      stage.removeEventListener("pointermove", look);
      stage.removeEventListener("pointerdown", look);
      stage.removeEventListener("pointerleave", away);
    };
  }, []);

  const won = news.seconds > 0;
  const press = () => {
    const hold = !still && !won;
    journey.words.still = hold;
    journey.words.reset = !hold;
    setStill(hold);
    if (!hold) setNews({ held: 0, seconds: 0, back: 0 });
    journey.redraw();
  };

  return (
    <div ref={ref} className="words">
      <p className="sr-only">{SENTENCE.join(" ")}.</p>
      <p className="words-flat" aria-hidden="true" data-still={still || undefined}>
        {SENTENCE.map((word, i) => (
          <span key={word}>
            {[...word].map((letter, k) => (
              <i key={k} style={{ transform: `translateY(${((i * 7 + k * 5) % 9) - 4}%) rotate(${((i * 13 + k * 29) % 37) - 18}deg) scaleX(${"bdpq".includes(letter) ? -1 : 1})` }}>{letter}</i>
            ))}{" "}
          </span>
        ))}
      </p>
      <p className="words-note" aria-live="polite">
        {won
          ? `You held it together in ${Math.round(news.seconds)} seconds and ${times(news.back)}. Readers with dyslexia often stop for longer and go back more, which is why I followed their eyes.`
          : still
            ? "Much easier. Now let them go and try it yourself."
            : news.held
              ? `${news.held} of ${SENTENCE.length} words held. Keep going before the first ones slip.`
              : "Look at a word until it settles: hold your cursor on it, or tap it."}
      </p>
      <button type="button" className="button" onClick={press}>{still || won ? "Let them go" : "Hold them all still"}</button>
    </div>
  );
}
