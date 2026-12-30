"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentType } from "react";
import type { Scene, WorldName } from "@/data/show";
import { journey } from "@/journey/state";

export type Shown = { slug: string; name: string; line: string; links: [label: string, href: string][]; scene?: Scene };

/** What there is to play with in each world. */
const DEMOS: Record<WorldName, ComponentType> = {
  chess: dynamic(() => import("@/components/PuzzleDemo").then(({ default: Puzzle }) => function WithHint() { return <Puzzle hint />; })),
  gaze: dynamic(() => import("@/components/GazeDemo")),
  steps: dynamic(() => import("@/components/Trek")),
  dyslexia: dynamic(() => import("@/components/HoldStill")),
  karakoram: dynamic(() => import("@/components/Daylight")),
};
/** When the eye is shut in the middle of a blink, and the words can change unseen. */
const SHUT = 310;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const Arrow = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

/** One screen that every project takes turns on, and a strip of film to pick them from. */
export default function ProjectStage({ projects }: { projects: Shown[] }) {
  const root = useRef<HTMLElement>(null);
  const strip = useRef<HTMLOListElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  /** The frame that's been picked, and the one whose words are up. They differ while the eye is closing. */
  const [picked, setPicked] = useState(0);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { scene, slug } = projects[at];
  const Demo = scene && DEMOS[scene.world];

  useEffect(() => {
    const { slug, scene } = projects[picked];
    // The world being looked at is built first, then its neighbours on the film.
    const near = [0, 1, -1, 2, -2].flatMap((step) => projects.at((picked + step) % projects.length)?.scene?.world ?? []);
    journey.show = { name: scene?.world ?? slug, scene, near, play: playing };
    journey.redraw();
  }, [projects, picked, playing]);

  useEffect(() => {
    if (picked === at) return;
    const timer = setTimeout(() => setAt(picked), journey.on && !calm() ? SHUT : 0);
    return () => clearTimeout(timer);
  }, [picked, at]);

  // The film rolls until the picked frame is in the middle.
  useEffect(() => {
    const film = strip.current;
    const frame = film?.children[picked];
    if (film && frame instanceof HTMLElement) {
      film.scrollTo({ left: frame.offsetLeft - (film.clientWidth - frame.offsetWidth) / 2, behavior: calm() ? "instant" : "smooth" });
    }
  }, [picked]);

  const pick = (i: number) => {
    setPlaying(false);
    setPicked((i + projects.length) % projects.length);
  };
  const stop = () => {
    setPlaying(false);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const box = root.current?.getBoundingClientRect();
      if (!box || box.top > innerHeight / 2 || box.bottom < innerHeight / 2 || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && playing) stop();
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (step && !playing) pick(picked + step);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  const from = useRef<{ x: number; y: number } | null>(null);
  const lift = (x: number, y: number) => {
    const start = from.current;
    from.current = null;
    if (!start || playing) return;
    const dx = x - start.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(y - start.y) * 1.8) pick(picked - Math.sign(dx));
  };

  return (
    <section
      ref={root} id="work" className={`projects place ${scene ? `${scene.world}-world` : ""}`} aria-label="Projects"
      data-gaze="Projects" data-next="Projects" data-playing={playing || undefined}
    >
      <div
        className="projects-pin"
        onPointerDown={(e) => { from.current = e.pointerType === "touch" && e.target instanceof Element && !e.target.closest(".film") ? { x: e.clientX, y: e.clientY } : null; }}
        onPointerUp={(e) => lift(e.clientX, e.clientY)}
      >
        {!playing && (
          <div key={slug} className="shot">
            <Image src={`/images/work/${slug}.webp`} alt="" fill sizes="(max-width: 860px) 92vw, 50vw" />
          </div>
        )}
        <div className="scrim" />

        {projects.map(({ slug, name, line, links, scene }, i) => {
          // Without anything to play with, the first link is the button.
          const rest = scene ? links : links.slice(1);
          return (
            <article key={slug} className="words-of" hidden={i !== at || playing}>
              <h2>{name}</h2>
              <p>{line}</p>
              <p className="links">
                {scene
                  ? <button ref={i === at ? opener : undefined} type="button" className="button" onClick={() => setPlaying(true)}>{scene.play}</button>
                  : links[0] && <a className="button" href={links[0][1]}>{links[0][0]}</a>}
                <Link href={`/work/${slug}`} transitionTypes={["pupil"]}>How I built it</Link>
                {rest.map(([label, href]) => <a key={href} href={href}>{label.replace(" on GitHub", "")}</a>)}
              </p>
            </article>
          );
        })}

        {playing && Demo && (
          <>
            <div className="scene-stage"><Demo /></div>
            <button ref={(button) => button?.focus({ preventScroll: true })} type="button" className="back" onClick={stop}>
              <Arrow d="M15 5l-7 7 7 7" />
              Back <span>to projects</span>
            </button>
          </>
        )}

        <nav className="film" aria-label="Projects" hidden={playing}>
          <button type="button" aria-label="Previous project" onClick={() => pick(picked - 1)}><Arrow d="M15 5l-7 7 7 7" /></button>
          <ol ref={strip}>
            {projects.map(({ slug, name }, i) => (
              <li key={slug}>
                <button type="button" aria-current={i === picked || undefined} onClick={() => pick(i)}>
                  <Image src={`/images/work/${slug}.webp`} alt="" width={264} height={176} />
                  <span>{name}</span>
                </button>
              </li>
            ))}
            <li>
              <Link href="/work" transitionTypes={["pupil"]}>
                <b>{projects.length}</b>
                <span>See them all</span>
              </Link>
            </li>
          </ol>
          <button type="button" aria-label="Next project" onClick={() => pick(picked + 1)}><Arrow d="M9 5l7 7-7 7" /></button>
        </nav>
      </div>
    </section>
  );
}
