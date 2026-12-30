import type { ReactNode } from "react";

export type Project = {
  slug: string;
  name: string;
  /** Search result title and description */
  title: string;
  description: string;
  lead: string;
  facts: [label: string, value: string][];
  links: [label: string, href: string][];
  repo: string;
  tech: string[];
  tryIt: string;
  sections: { heading: string; body: ReactNode }[];
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SEASON = ["usually shut by snow", "possible but cold", "good"];

// For each month from January: 0 is shut, 1 is possible and 2 is good.
const STOPS = [
  { name: "Skardu", seasons: "111222222211" },
  { name: "Fairy Meadows", seasons: "000012222100" },
  { name: "Hunza", seasons: "111222222211" },
  { name: "Passu", seasons: "111222222211" },
  { name: "Khunjerab Pass", seasons: "000122222110" },
];

const Seasons = () => (
  <ul className="seasons">
    {STOPS.map(({ name, seasons }) => (
      <li key={name}>
        <span>{name}</span>
        <span>
          {MONTHS.map((month, i) => (
            <i key={month} data-s={seasons[i]} title={`${month}: ${SEASON[Number(seasons[i])]}`}>{month[0]}</i>
          ))}
        </span>
      </li>
    ))}
  </ul>
);

export const projects: Project[] = [
  {
    slug: "gaze",
    name: "Gaze",
    title: "Gaze, Webcam Eye Tracking and Reading Heatmaps | Muhammad Ali Awan",
    description:
      "How Muhammad Ali Awan built Gaze: open source reading heatmaps for any website, from an ordinary webcam, with video that never leaves the browser.",
    lead: "Reading heatmaps for any website, from an ordinary webcam. The video never leaves the reader’s browser.",
    facts: [
      ["What", "Open source analytics tool and SDK"],
      ["Built with", "TypeScript, Next.js, MediaPipe, Postgres"],
      ["Tested with", "Vitest and Playwright, on every push"],
    ],
    links: [
      ["Try it with your webcam", "https://gaze-roan-pi.vercel.app/try"],
      ["Code on GitHub", "https://github.com/ali-awan-7359/gaze"],
    ],
    repo: "https://github.com/ali-awan-7359/gaze",
    tech: ["TypeScript", "Next.js", "React", "MediaPipe", "PostgreSQL", "Playwright"],
    tryIt: "Move your cursor or finger along the lines and watch the heat build. Then make the webcam worse, and see the time leak into the paragraphs next door.",
    sections: [
      {
        heading: "Picking up where I left off",
        body: (
          <p>
            My final year project could tell left from right. I wanted to know if a webcam could manage something more
            useful: which paragraph someone is on. Page analytics can&rsquo;t tell you that. They know a page was
            opened, and little about whether anyone read it.
          </p>
        ),
      },
      {
        heading: "Learning one pair of eyes",
        body: (
          <>
            <p>
              Everyone&rsquo;s eyes and desk are different, so Gaze starts fresh with each reader. They follow 13 dots
              while MediaPipe marks 478 points on their face. From those, Gaze keeps where each iris sits, how open the
              eyes are, the head&rsquo;s position and a tiny gray picture of each eye.
            </p>
            <p>
              That trains a small ridge regression, which I wrote from scratch. It tries three ways of reading the eyes
              and keeps the best for this person. To choose, it leaves out one whole dot at a time and tries to predict
              it. Leaving out single frames would be cheating, because frames of the same dot are almost identical.
            </p>
          </>
        ),
      },
      {
        heading: "Admitting how wrong it is",
        body: (
          <>
            <p>
              Four more dots, never used for training, measure how far off it is. If that barely beats always guessing
              the middle of the screen, the session is refused.
            </p>
            <p>
              Otherwise the error becomes part of the answer. Each look is a blur as wide as the error, and every
              paragraph gets the part of the blur that covers it. The slider above changes that width.
            </p>
          </>
        ),
      },
      {
        heading: "The video stays put",
        body: (
          <p>
            Nothing turns on until the reader says yes. Frames are read in the tab and dropped, and only areas and
            times are sent. Newer versions of the vision library report usage to Google, so I pinned an older one, and
            a browser test fails if anything contacts a server it shouldn&rsquo;t.
          </p>
        ),
      },
      {
        heading: "Then someone wears glasses",
        body: (
          <p>
            Reflections can cover the iris and pull its points out of place. That&rsquo;s why Gaze also learns from the
            picture of the whole eye, which copes better. When your lenses catch the light, it tells you and explains
            how to fix it.
          </p>
        ),
      },
      {
        heading: "What I don’t know yet",
        body: (
          <p>
            I haven&rsquo;t run a study with real people, so I have no accuracy figure to give you. The automated tests
            use painted eyes, which prove that everything connects, not that it reads yours well. It&rsquo;s built for
            paragraphs, not words. <a href="https://gaze-roan-pi.vercel.app/try">Try it</a> and it will show you
            your own error.
          </p>
        ),
      },
    ],
  },
  {
    slug: "steps",
    name: "Steps",
    title: "Steps, a Free Step Counter App in Flutter | Muhammad Ali Awan",
    description:
      "How Muhammad Ali Awan built Steps: a free step counter in Flutter, Kotlin and Swift with real 3D routes to walk, no ads, no account and no subscription.",
    lead: "A free step counter that turns your daily walk into the way to K2, the Camino or once around the Moon. No ads, no account, no subscription.",
    facts: [
      ["What", "Step counter and walking companion"],
      ["Built with", "Flutter, Kotlin, Swift, SQLite"],
      ["Runs on", "Android 8 or later, and iPhone if you build it yourself"],
    ],
    links: [
      ["Get it for Android", "https://github.com/ali-awan-7359/Steps/releases/latest"],
      ["Code on GitHub", "https://github.com/ali-awan-7359/Steps"],
    ],
    repo: "https://github.com/ali-awan-7359/Steps",
    tech: ["Flutter", "Dart", "Kotlin", "Swift", "SQLite"],
    tryIt: "Choose how many steps you’d take a day, and see how long it is to the foot of K2. Each white dot is where you’d sleep.",
    sections: [
      {
        heading: "What others charge for",
        body: (
          <p>
            Many step counters put the good parts behind a subscription. Steps just includes them: reports, GPS
            workouts, training plans with a coach, water, sleep and weight, and a daily goal worked out for you.
          </p>
        ),
      },
      {
        heading: "Counting while you forget about it",
        body: (
          <>
            <p>
              Android phones have a small chip that counts steps by itself. A Kotlin service reads it in the background,
              and on iPhone a Swift bridge asks Core Motion.
            </p>
            <p>
              The chip only gives one running total, and it goes back to zero when the phone restarts. If the app was
              closed for a while, there&rsquo;s a pile of steps and no times. Steps works out how long the gap was and
              spreads them over those hours, so the chart by hour stays believable.
            </p>
          </>
        ),
      },
      {
        heading: "Real places to walk to",
        body: (
          <>
            <p>
              There are eleven journeys, from 7 km up Snowdon to 10,921 km around the Moon, all at their real length. I
              wrote a Python tool that joins satellite pictures, measured heights and the mapped path into one small
              model of each place. It ships inside the app, so it works offline.
            </p>
            <p>
              The app has no 3D engine. It works out where every corner of the land falls on the screen and hands the
              triangles to Flutter&rsquo;s own canvas. The map above and the glacier on my home page come from the same
              sources, with evening light added.
            </p>
          </>
        ),
      },
      {
        heading: "Yours, on your phone",
        body: (
          <p>
            Everything is stored on the phone. The daily backup can go to your own Google Drive without signing in to
            anything: Android&rsquo;s file picker makes one file there, and that file is all the app can reach.
          </p>
        ),
      },
      {
        heading: "Updates without an app store",
        body: (
          <p>
            Steps updates itself from GitHub. It checks each download against its
            SHA-256 fingerprint before installing. Its first question goes to a small file published with every
            version, because GitHub&rsquo;s own service allows 60 questions an hour from one connection, which a whole
            household or mobile network may share.
          </p>
        ),
      },
      {
        heading: "What it doesn’t do",
        body: (
          <p>
            There&rsquo;s no smartwatch app and no sync with Apple Health. On iPhone you have to build and sign it
            yourself, and a few things are missing there, such as the live notification and the home screen widget.
          </p>
        ),
      },
    ],
  },
  {
    slug: "chess-openings",
    name: "Chess Openings",
    title: "Chess Openings, a Free Opening Trainer | Muhammad Ali Awan",
    description:
      "How Muhammad Ali Awan built Chess Openings: a free trainer with 3,865 named lines, twelve bots, games with friends and game review, all in the browser.",
    lead: "Learn 3,865 chess openings, play bots or friends, and get every game reviewed. All free, with no account.",
    facts: [
      ["What", "Chess trainer, with bots and game review"],
      ["Built with", "TypeScript, React, Vite, Stockfish"],
      ["License", "Open source, GPL-3.0"],
    ],
    links: [
      ["Learn an opening", "https://chessopens.vercel.app"],
      ["Code on GitHub", "https://github.com/ali-awan-7359/chessOpenings"],
    ],
    repo: "https://github.com/ali-awan-7359/chessOpenings",
    tech: ["TypeScript", "React", "Vite", "Stockfish", "WebRTC"],
    tryIt: "Pick a move, then the reply, and watch the opening’s name change as you go.",
    sections: [
      {
        heading: "Learning by playing it",
        body: (
          <p>
            Arrows show you a new line once, then you play it from memory. Get it right and it comes back after 1, 3, 7,
            16, 35 and 80 days. Slip up and it&rsquo;s back tomorrow.
          </p>
        ),
      },
      {
        heading: "Twelve bots, one engine",
        body: (
          <p>
            Stockfish is one of the strongest chess engines there is, and it runs inside the browser tab. Beating it is
            hopeless, so the easier bots get habits instead. Dot can&rsquo;t stop pushing pawns, Bruno takes anything he
            can reach, and Echo copies your moves until you set a trap for it. The last one is Stockfish with no limits.
          </p>
        ),
      },
      {
        heading: "Game review, free",
        body: (
          <p>
            Finish a game, or paste one from anywhere, and it grades every move, scores both sides for accuracy and lets
            you try your mistakes again. The work happens on your own computer, so there&rsquo;s no server to pay for
            and nothing to put behind a paywall. To save you waiting, it runs up to four copies of Stockfish at once.
          </p>
        ),
      },
      {
        heading: "Playing a friend without a server",
        body: (
          <p>
            Send a friend a link and your two browsers talk to each other directly over WebRTC. A free public service
            introduces them, and passes the moves along if they can&rsquo;t connect. Nothing about the game is stored.
          </p>
        ),
      },
      {
        heading: "A page for every opening",
        body: (
          <p>
            An app that draws itself in the browser is hard for search engines to read. So the build writes a real page
            for every opening and its bigger variations, each with its own title and description.
          </p>
        ),
      },
      {
        heading: "What it doesn’t do",
        body: (
          <p>
            Your progress lives in your browser, so it doesn&rsquo;t follow you to another device unless you back it up
            and restore it there. The names and moves come from the{" "}
            <a href="https://github.com/lichess-org/chess-openings">Lichess opening book</a>, which is free for anyone to use.
          </p>
        ),
      },
    ],
  },
  {
    slug: "dyslexia-eye-tracking",
    name: "Spotting dyslexia with a webcam",
    title: "Dyslexia Detection with Webcam Eye Tracking | Muhammad Ali Awan",
    description:
      "Final year project by Muhammad Ali Awan at COMSATS University Islamabad: tracking a reader's eyes through a webcam, with machine learning to help detect dyslexia.",
    lead: "My final year project: a system that follows a reader's eyes through an ordinary webcam and uses machine learning to help detect dyslexia.",
    facts: [
      ["Where", "COMSATS University Islamabad"],
      ["What", "Final year project, BS Computer Science"],
      ["Built with", "Python, OpenCV, dlib, machine learning"],
    ],
    links: [["Early gaze-tracking script", "https://github.com/ali-awan-7359/eyegazeFYP"]],
    repo: "https://github.com/ali-awan-7359/eyegazeFYP",
    tech: ["Python", "OpenCV", "dlib", "Machine learning"],
    tryIt: "Move your cursor and the eye calls out where it's looking. Press and hold to make it blink.",
    sections: [
      {
        heading: "Why eyes?",
        body: (
          <p>
            Reading isn&rsquo;t a smooth glide along the line. Eyes pause, jump ahead and sometimes jump back. Readers
            with dyslexia often pause more, for longer, and go back more. Lab eye trackers can record that, but most
            people already have a webcam.
          </p>
        ),
      },
      {
        heading: "Finding the eye",
        body: (
          <p>
            Each frame goes through a face detector, then a model that places 68 landmarks on the face. Six of them sit
            around each eye. They&rsquo;re the dots you can see on the eye above, and everything else is measured from them.
          </p>
        ),
      },
      {
        heading: "Left, center or right",
        body: (
          <>
            <p>
              The script cuts out the eye and turns it black and white, so the dark iris separates from the white around
              it. Then it splits the eye down the middle and counts the white pixels on each side.
            </p>
            <p>
              Dividing left by right gives one number, averaged over both eyes. Up to 1 reads as right, from 1 to 3 as
              center, and 3 or more as left.
            </p>
          </>
        ),
      },
      {
        heading: "Catching a blink",
        body: (
          <p>
            An open eye is roughly almond shaped. A closing one gets flatter while its width stays the same. So the
            script divides width by height, and anything over 5.7 counts as a blink.
          </p>
        ),
      },
      {
        heading: "Where it breaks",
        body: (
          <p>
            Those cut-off numbers are fixed in this early version, so lighting and camera angle affect it. The public code is that
            first gaze script. The full project went on to add the machine learning that classifies the results.
          </p>
        ),
      },
    ],
  },
  {
    slug: "karakoram-trails",
    name: "Karakoram Trails",
    title: "Karakoram Trails, 3D Travel Website | Muhammad Ali Awan",
    description:
      "How Muhammad Ali Awan built Karakoram Trails, a Next.js and Three.js travel website for northern Pakistan that you scroll through as a 3D drive up the Karakoram Highway.",
    lead: "A travel website you drive through in 3D, up the Karakoram Highway, for a guide who lives in Skardu.",
    facts: [
      ["For", "Luqman, Karakoram Trails"],
      ["What", "Travel website and trip planner"],
      ["Built with", "Next.js, TypeScript, Three.js, Tailwind CSS"],
    ],
    links: [
      ["Visit the site", "https://tourism-website-five-chi.vercel.app"],
      ["Code on GitHub", "https://github.com/ali-awan-7359/tourismWebsite"],
    ],
    repo: "https://github.com/ali-awan-7359/tourismWebsite",
    tech: ["Next.js", "TypeScript", "React", "Three.js", "Tailwind CSS"],
    tryIt: "A short stretch of the drive. Move the sun, or scroll to get going.",
    sections: [
      {
        heading: "The road is the layout",
        body: (
          <>
            <p>
              Scrolling drives a small black Prado up the highway from Raikot Bridge. Each place Luqman takes people is a
              stop beside the road, with its own land, light and time of day.
            </p>
            <p>
              The stretch above is a taste of it, built for this portfolio. The real drive is much longer, and falls back
              to a flat map for browsers without 3D and for people who&rsquo;ve asked their device for less movement.
            </p>
          </>
        ),
      },
      {
        heading: "The road forks",
        body: (
          <>
            <p>
              Near Jaglot the car stops and waits for you to choose: north through Hunza to Khunjerab Pass, or east
              through Skardu, Deosai and Shigar to a second fork, for Khaplu or Kharmang.
            </p>
            <p>
              That makes three complete worlds. They match exactly up to the fork where they part and for about 500 meters
              past it, and a ridge hides the rest, so nothing jumps when you pick a road. The one you&rsquo;re most likely
              to pick is built ahead of time, a few milliseconds in each frame.
            </p>
          </>
        ),
      },
      {
        heading: "The mountains are real",
        body: (
          <p>
            Nanga Parbat, Rakaposhi and the Passu Cones take their shapes from public elevation data. A script cuts out
            each one the way you&rsquo;d see it from its stop and saves it as a small grid of heights, which the page folds
            into the mountain. Elevation data smooths away thin needles, so the page sharpens the Passu Cones again.
          </p>
        ),
      },
      {
        heading: "A title behind the mountain",
        body: (
          <p>
            The name stands between the sky and the peaks. The opening is one scene from the 3D world saved as two
            pictures, the sky and everything in front of it, with the title in between.
          </p>
        ),
      },
      {
        heading: "A planner that respects the snow",
        body: (
          <>
            <p>
              Pick a month and each place tells you whether it&rsquo;s a good time to go (dark), possible but cold (light),
              or usually shut by snow (gray).
            </p>
            <Seasons />
            <p>
              Your choices become a WhatsApp message to Luqman that you can edit first. There&rsquo;s no account and no
              form, and the site stores nothing.
            </p>
          </>
        ),
      },
    ],
  },
  {
    slug: "4-pawn-puzzle",
    name: "4 Pawn Puzzle",
    title: "4 Pawn Puzzle, a Chess Puzzle and Solver | Muhammad Ali Awan",
    description:
      "How Muhammad Ali Awan built the 4 Pawn Puzzle, a chess puzzle on a broken board, with a solver that finds the shortest solution in 25 moves.",
    lead: "A chess puzzle on a board with holes in it, and a solver that can prove the best answer takes 25 moves.",
    facts: [
      ["What", "Browser game and solver"],
      ["Squares", "17, out of a 4 by 6 board"],
      ["Built with", "Next.js, TypeScript, Tailwind CSS"],
    ],
    links: [
      ["Play the full version", "https://4pawnpuzzle.vercel.app"],
      ["Code on GitHub", "https://github.com/ali-awan-7359/4PawnPuzzle"],
    ],
    repo: "https://github.com/ali-awan-7359/4PawnPuzzle",
    tech: ["Next.js", "TypeScript", "React", "Tailwind CSS", "Web Workers"],
    tryIt: "Tap a white piece, then a marked square. Capture all four black pawns.",
    sections: [
      {
        heading: "The missing row is the puzzle",
        body: (
          <p>
            One whole row is gone, and bishops, rooks and pawns can&rsquo;t cross it. Only the knight can jump the gap, and
            it starts boxed in behind eleven of its own pieces. So it&rsquo;s really a sliding puzzle dressed up as chess.
          </p>
        ),
      },
      {
        heading: "Trying everything, in order",
        body: (
          <p>
            The solver looks at every position one move away, then every position two moves away, and so on. The first time
            it finds a board with no pawns left, that has to be the shortest way there. From the start that&rsquo;s 25
            moves, after looking at roughly 92,000 positions.
          </p>
        ),
      },
      {
        heading: "Making it small enough",
        body: (
          <p>
            Two rooks that swap places leave you in the same situation, so the solver treats them as the same position.
            That one idea keeps the search small enough to finish in a browser. It runs in a background thread, so the
            board never freezes.
          </p>
        ),
      },
      {
        heading: "It can tell you when you’re stuck",
        body: (
          <p>
            Pawns can&rsquo;t move backwards, so some mistakes are permanent. Ask for the solution from anywhere and it either
            plays the quickest way out or tells you there isn&rsquo;t one. The idea for the puzzle came from Puzzleguy on
            YouTube.
          </p>
        ),
      },
    ],
  },
];
