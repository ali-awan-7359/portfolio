"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import CopyEmail from "@/components/CopyEmail";
import { contact } from "@/data/resume";
import { journey } from "@/journey/state";
import { createIris, irisColour } from "@/lib/iris";

const WORDS = [
  ["a founder", "a recruiter", "an engineer", "just curious"],
  ["a project", "a job", "your work", "that eye"],
  ["No rush.", "This week?", "Today, if you can."],
] as const;
const BLINK = 300;
const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n));

export default function WriteToMe() {
  const [picks, setPicks] = useState([0, 0, 0]);
  const [who, what, when] = picks.map((pick, i) => WORDS[i][pick]);
  const message = `Hi Ali, I'm ${who}. I'd like to talk about ${what}. ${when}`;

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sendRef = useRef<HTMLAnchorElement>(null);
  const blinkAt = useRef(-Infinity);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const send = sendRef.current;
    if (!stage || !canvas || !send) return;
    journey.button = send;
    const iris = createIris(canvas);
    if (!iris) {
      canvas.hidden = true;
      return;
    }

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const aim = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    let wide = 1;
    let frame = 0;
    let onScreen = false;

    const draw = (time: number) => {
      frame = 0;
      if (journey.on) {
        // The moon in the valley is the eye instead.
        send.style.transform = "";
        if (onScreen && !calm) request();
        return;
      }
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const box = stage.getBoundingClientRect();
      const ready = send.matches(":hover, :focus-visible");
      // Hold still while someone is about to press.
      look.x += ((ready ? 0 : aim.x) - look.x) * 0.08;
      look.y += ((ready ? 0 : aim.y) - look.y) * 0.08;
      wide += ((ready ? 1.1 : 1) - wide) * 0.12;

      const entered = calm ? 1 : clamp((innerHeight - box.top) / (h * 0.8));
      const t = (time - blinkAt.current) / BLINK;
      const lid = !calm && t < 1 ? Math.abs(1 - 2 * t) : 1;
      const x = look.x * Math.min(w * 0.07, 70);
      const y = look.y * h * 0.05;
      const base = send.offsetWidth / 2;
      const size = Math.min(h * 0.47, w * 0.48);
      iris.draw(
        {
          x: w / 2 + x,
          y: h / 2 + y,
          pupil: base * wide * (calm ? 1 : 1 + 0.012 * Math.sin(time / 900)),
          iris: size,
          shineX: -size * 0.52 - x * 0.6,
          shineY: -size * 0.5 - y * 0.6,
          open: 0.56 * entered ** 2 * lid,
          shade: 1,
        },
        calm,
      );
      send.style.transform = `translate(${x}px, ${y}px)`;
      if (onScreen && !calm) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (calm) return;
      const box = stage.getBoundingClientRect();
      aim.x = clamp((e.clientX - box.left - box.width / 2) / (box.width / 2), -1, 1);
      aim.y = clamp((e.clientY - box.top - box.height / 2) / box.height, -1, 1);
    };
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) request();
    });
    seen.observe(stage);
    const resize = new ResizeObserver(request);
    resize.observe(canvas);
    const unsubscribe = irisColour.subscribe(request);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onMove, { passive: true });
    return () => {
      journey.button = null;
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      unsubscribe();
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onMove);
    };
  }, []);

  const blink = (e: MouseEvent) => {
    blinkAt.current = e.timeStamp;
  };
  const word = (i: number) => (
    <button
      type="button"
      aria-label={`${WORDS[i][picks[i]]} (change)`}
      onClick={(e) => {
        setPicks(picks.map((pick, j) => (j === i ? (pick + 1) % WORDS[j].length : pick)));
        blink(e);
      }}
    >
      {/* The key restarts the entrance each time the word changes. */}
      <span key={picks[i]}>{WORDS[i][picks[i]]}</span>
    </button>
  );

  return (
    <div className="write" data-road="2540 2650" data-shot="20 4 -2 120 40 56 0.2 0.75 0">
      <div className="wrap">
        <h2>Your turn to write</h2>
        <p>Tap the underlined words until it sounds like you, then press the pupil of the moon. It opens WhatsApp, where I&rsquo;m quickest to reach.</p>
        <p className="message">
          Hi Ali, I&rsquo;m {word(0)}. I&rsquo;d like to talk about {word(1)}. {word(2)}
        </p>
      </div>
      <div ref={stageRef} className="send-stage">
        <div className="css-iris" aria-hidden="true" />
        <canvas ref={canvasRef} aria-hidden="true" />
        <a
          ref={sendRef}
          className="send"
          href={`${contact.whatsapp.href}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={blink}
        >
          <span>Send on WhatsApp</span>
        </a>
      </div>
      <footer className="wrap">
        <a href={contact.whatsapp.href}>{contact.whatsapp.label}</a>
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
        <CopyEmail email={contact.email} />
        <a href={contact.github}>GitHub</a>
        <a href={contact.linkedin}>LinkedIn</a>
      </footer>
    </div>
  );
}
