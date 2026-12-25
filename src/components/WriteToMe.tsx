"use client";

import { useEffect, useRef, useState } from "react";
import CopyEmail from "@/components/CopyEmail";
import LensLinks from "@/components/LensLinks";
import { contact } from "@/data/resume";
import { journey } from "@/journey/state";

const WORDS = [
  ["a founder", "a recruiter", "an engineer", "just curious"],
  ["a project", "a job", "your work", "that moon"],
  ["No rush.", "This week?", "Today, if you can."],
] as const;

export default function WriteToMe() {
  const [picks, setPicks] = useState([0, 0, 0]);
  const [who, what, when] = picks.map((pick, i) => WORDS[i][pick]);
  const message = `Hi Ali, I'm ${who}. I'd like to talk about ${what}. ${when}`;

  const sendRef = useRef<HTMLAnchorElement>(null);

  // The moon in the valley comes and settles behind the link.
  useEffect(() => {
    journey.button = sendRef.current;
    return () => {
      journey.button = null;
    };
  }, []);

  const word = (i: number) => (
    <button
      type="button"
      aria-label={`${WORDS[i][picks[i]]} (change)`}
      onClick={() => setPicks(picks.map((pick, j) => (j === i ? (pick + 1) % WORDS[j].length : pick)))}
    >
      {/* The key restarts the entrance each time the word changes. */}
      <span key={picks[i]}>{WORDS[i][picks[i]]}</span>
    </button>
  );

  return (
    <div className="write" data-next="Write to me" data-road="2540 2650" data-shot="20 4 -2 120 40 56 0.2 0.75 0">
      <div className="wrap write-row">
        <div>
          <h2>Your turn to write</h2>
          <p>Tap the underlined words until it sounds like you. Then press the moon, and it opens in WhatsApp ready to send.</p>
          <p className="message">
            Hi Ali, I&rsquo;m <span className="keep">{word(0)}.</span> I&rsquo;d like to talk about <span className="keep">{word(1)}.</span> {word(2)}
          </p>
        </div>
        <a
          ref={sendRef}
          className="send"
          href={`${contact.whatsapp.href}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>
            Send on WhatsApp
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </span>
        </a>
      </div>
      <footer className="wrap">
        <a href={contact.whatsapp.href}>{contact.whatsapp.label}</a>
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
        <CopyEmail email={contact.email} />
        <LensLinks only={["GitHub", "LinkedIn"]} />
      </footer>
    </div>
  );
}
