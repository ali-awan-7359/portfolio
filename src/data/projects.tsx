import type { ReactNode } from "react";
import { STOPS } from "@/lib/drive";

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

const Seasons = () => (
  <ul className="seasons">
    {STOPS.map(({ id, name, seasons }) => (
      <li key={id}>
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
    slug: "elite-cars-sales-os",
    name: "Elite Cars Sales OS",
    title: "Elite Cars Sales OS, Sales Research Tool | Muhammad Ali Awan",
    description:
      "How Muhammad Ali Awan built a sales research and outreach tool with Next.js, TypeScript and SQLite that knows when not to send an email.",
    lead: "A research and outreach tool for a UK chauffeur company. Most of the work went into knowing when not to send.",
    facts: [
      ["For", "Elite Cars, executive chauffeurs"],
      ["What", "Lead research, enrichment and email"],
      ["Built with", "Next.js, TypeScript, SQLite, Nodemailer"],
    ],
    links: [["Code on GitHub", "https://github.com/ali-awan-7359/elitecarsmyCRM"]],
    repo: "https://github.com/ali-awan-7359/elitecarsmyCRM",
    tech: ["Next.js", "TypeScript", "React", "SQLite", "Companies House API"],
    tryIt: "Tick the companies that must never be contacted, then send the batch and see what gets refused.",
    sections: [
      {
        heading: "Start with real companies",
        body: (
          <p>
            The tool asks the Companies House API for active, registered businesses in 18 towns around Berkshire, Surrey
            and Buckinghamshire. Each one is scored by its industry code. A wedding venue is a far better fit for a
            chauffeur than a waste contractor.
          </p>
        ),
      },
      {
        heading: "Guess, then doubt the guess",
        body: (
          <>
            <p>
              Companies House holds no websites or emails, so the tool works out likely web addresses from the company
              name. Most guesses are wrong, which makes the checking more important than the guessing.
            </p>
            <ol>
              <li>Does the domain exist at all?</li>
              <li>Does it redirect to somebody else?</li>
              <li>Is it a parked or placeholder page?</li>
              <li>Does the page actually mention this company?</li>
            </ol>
            <p>
              Words like &ldquo;hotel&rdquo;, &ldquo;group&rdquo; and &ldquo;services&rdquo; don&rsquo;t count as a
              match, because half the businesses in England use them.
            </p>
          </>
        ),
      },
      {
        heading: "Say how sure you are",
        body: (
          <p>
            Every address gets a rating of high, medium or low. An email on a different domain from the website is always
            low. Low ratings aren&rsquo;t sent by default, so a bad guess costs nothing.
          </p>
        ),
      },
      {
        heading: "Check again at the last second",
        body: (
          <p>
            People get added to the do-not-contact list after a campaign is queued. So the exclusion and unsubscribe
            lists are checked at the moment of sending, not only when the batch is made. Emails go out 20 to a batch, two
            minutes apart by default, each with one-click unsubscribe.
          </p>
        ),
      },
    ],
  },
  {
    slug: "karakoram-trails",
    name: "Karakoram Trails",
    title: "Karakoram Trails, Travel Website | Muhammad Ali Awan",
    description:
      "How Muhammad Ali Awan built Karakoram Trails, a Next.js travel website for northern Pakistan laid out as a drive up the Karakoram Highway.",
    lead: "A travel website laid out as a drive up the Karakoram Highway, for a guide who lives in Skardu.",
    facts: [
      ["For", "Luqman, Karakoram Trails"],
      ["What", "Travel website and trip planner"],
      ["Built with", "Next.js, TypeScript, Tailwind CSS, Motion"],
    ],
    links: [
      ["Visit the site", "https://tourism-website-five-chi.vercel.app"],
      ["Code on GitHub", "https://github.com/ali-awan-7359/tourismWebsite"],
    ],
    repo: "https://github.com/ali-awan-7359/tourismWebsite",
    tech: ["Next.js", "TypeScript", "React", "Tailwind CSS", "Motion"],
    tryIt: "Drag the time of day, then keep scrolling to drive the road yourself.",
    sections: [
      {
        heading: "The road is the layout",
        body: (
          <>
            <p>
              Scrolling drives a small black Prado up the highway, from Skardu to the Chinese border. The five stops along
              the way are the places Luqman takes people.
            </p>
            <p>
              The drive above is a version I made for this portfolio. On the real site the road runs down the page, between
              the photos and the words.
            </p>
          </>
        ),
      },
      {
        heading: "It draws itself",
        body: (
          <p>
            The road isn&rsquo;t an image. The page measures where each stop has landed, then draws a curve through them,
            so it still fits on a phone or when a new place is added. The car follows the curve, turns with the bends,
            and eases in so it seems to brake when you stop scrolling.
          </p>
        ),
      },
      {
        heading: "Every stop has its own ground",
        body: (
          <>
            <p>
              Dunes at Skardu, pines and tents at Fairy Meadows, blossom and goats in Hunza, rock at Passu. By Khunjerab
              it&rsquo;s night, it&rsquo;s snowing and the headlights are on.
            </p>
            <p>
              None of it is placed by hand. The code throws trees and rocks at the land and keeps only the ones that miss
              the road, the river, the text and each other. The randomness starts from a fixed number, so the landscape is
              the same on every visit.
            </p>
          </>
        ),
      },
      {
        heading: "A title behind the weather",
        body: (
          <p>
            The name stands behind the clouds and peaks. It&rsquo;s the same photo used twice: once whole, and once on
            top with the sky removed. The title sits between them and sinks as you scroll.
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
