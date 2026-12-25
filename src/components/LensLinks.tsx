import { contact } from "@/data/resume";

const ICONS: Record<string, string> = {
  GitHub: "M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.02 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3",
  LinkedIn: "M5 2.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zM3 9h4v12.4H3zM9.5 9h3.8v1.7h.05c.55-1 1.85-2.05 3.75-2.05 4 0 4.75 2.65 4.75 6.1v6.65h-4v-5.9c0-1.4 0-3.2-1.95-3.2s-2.4 1.55-2.4 3.1v6h-4z",
  X: "M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z",
  YouTube: "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6z",
  Instagram: "M7 1.5h10A5.5 5.5 0 0 1 22.5 7v10a5.5 5.5 0 0 1-5.5 5.5H7A5.5 5.5 0 0 1 1.5 17V7A5.5 5.5 0 0 1 7 1.5zm0 2.2A3.3 3.3 0 0 0 3.7 7v10A3.3 3.3 0 0 0 7 20.3h10a3.3 3.3 0 0 0 3.3-3.3V7A3.3 3.3 0 0 0 17 3.7zM12 6.6a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8zm0 2.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM17.7 5a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z",
};
const PROFILES: [string, string][] = [["GitHub", contact.github], ...contact.profiles];

/** Links to other sites as small camera lenses, with where they go engraved around the ring like on the big one. */
export default function LensLinks({ only }: { only?: string[] }) {
  return (
    <p className="lens-links">
      {PROFILES.filter(([name]) => !only || only.includes(name)).map(([name, href]) => {
        const handle = new URL(href).pathname.split("/").filter(Boolean).at(-1) ?? "";
        const id = `ring-${name}`;
        return (
          <a key={name} href={href} rel="me" aria-label={name}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <path id={id} d="M60 104.5a44.5 44.5 0 1 1 .01 0" />
                <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="1">
                  <stop stopColor="#4a4e55" /><stop offset="0.45" stopColor="#141619" /><stop offset="1" stopColor="#33363b" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="59" fill={`url(#${id}-metal)`} />
              <circle className="lens-rim" cx="60" cy="60" r="57" />
              <circle cx="60" cy="60" r="54.5" fill="#0b0c0e" />
              <text className="lens-ring">
                <textPath href={`#${id}`} textLength="276">{`${name} · ${handle.replace("@", "")} · `.toUpperCase()}</textPath>
              </text>
              <circle className="lens-glass" cx="60" cy="60" r="36" />
              <path className="lens-glare" d="M33 53a28 28 0 0 1 19-20" />
              <path className="lens-icon" fillRule="evenodd" transform="translate(43.2 43.2) scale(1.4)" d={ICONS[name]} />
            </svg>
          </a>
        );
      })}
    </p>
  );
}
