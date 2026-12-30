<div align="center">

# Portfolio

The personal portfolio of **Muhammad Ali Awan**, full-stack developer.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

**[Visit the live site](https://ali-awan.vercel.app)**

[![A road through a mountain valley with Muhammad Ali Awan's name over it](src/app/opengraph-image.jpg)](https://ali-awan.vercel.app)

</div>

The home page is short on purpose: who I am, what I've built, where I've worked and how to reach me.

For anyone with a few more minutes there's [the drive](https://ali-awan.vercel.app/drive), the same portfolio as one long 3D road from dawn to moonlight. It opens through a camera lens, because my final year project tracked eyes through a webcam to help detect dyslexia. Each project is a world of its own, and a blink takes you from one to the next. A small road sign always says what's next.

The drive also borrows the way eye-tracking studies draw reading. Your cursor stands in for your eyes: each pause leaves a circle, and at the end the page shows you how you read it. The trail never leaves your browser.

## What you can play with on the drive

| Section | Interaction |
| --- | --- |
| Opening | A lens whose engraved ring turns with your cursor, and whose shutter snaps when you click, with a road that shows you the way in |
| Whole page | A live reading trail, and four colours that set the accent |
| 4 Pawn Puzzle | Play it on a giant stone board under the northern lights, or watch the shortest solution (25 moves), then carry on to the full version |
| Gaze | Step up to a wall of text, read a paragraph with your cursor or finger and watch the heat build, then make the webcam less accurate |
| Steps | Walk up the real Baltoro Glacier behind a hiker who leaves footprints, then choose how many steps you take a day and see how many days it is to K2 Base Camp |
| Chess Openings | Watch a tree grow where every branch is a real move from the opening book, then play an opening on the board in front of it and see your branch light up |
| Dyslexia project | Hold a drifting sentence still, one word at a time, and see how long it took and how often you went back |
| Karakoram Trails | Drive towards the real shape of Nanga Parbat, and move the sun over it. Its case study has a short 3D stretch that hands over to the [real site](https://tourism-website-five-chi.vercel.app) |
| Contact | Build a message from tappable words, then press the moon beside it to send it on WhatsApp |

## How it stays smooth

- **It adapts to the computer.** The site times its own frames and, if it falls behind, gives up edge smoothing first, then glow, and a little sharpness last. It ignores the slow seconds while things load, and goes back up when it can.
- **It works without 3D.** Browsers without WebGL get flat versions you can still use.
- **It respects reduced motion.** The camera cuts from place to place instead of travelling.

## Adding a project

The home page shows the first six and links to the rest, so it stays short however many there are.

1. Add its case study to `src/data/projects.tsx`.
2. Put a 3:2 picture at `public/images/projects/<slug>.webp` and a 1200 by 630 share image at `public/og/<slug>.jpg`.
3. If you like, give it a shorter line in `src/data/show.ts`. A stop on the drive is optional too: its words go in a component like `src/components/Openings.tsx`, and its world in `src/journey`.

## Pages

| Address | What's there |
| --- | --- |
| `/` | Projects, experience, skills and contact |
| `/drive` | The 3D version |
| `/about` | A longer introduction |
| `/cv` | The CV, which is also what gets printed to `public/Muhammad-Ali-Awan-CV.pdf` |
| `/work` | Every project at once |
| `/work/...` | How each project was built, with its demo |

Every page has its own title, description, share image and structured data. `src/lib/site.ts` holds the site address and the details search engines read.

## Getting started

You need [Node.js](https://nodejs.org) 20.9 or later.

```bash
git clone https://github.com/ali-awan-7359/portfolio.git
cd portfolio
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Creates a production build |
| `npm run start` | Serves the production build |
| `npm run lint` | Checks the code with ESLint |
| `npm test` | Checks the puzzle rules and solution, and the heatmap maths (needs Node.js 22.18 or later) |

## Project structure

```text
src/
├── app/           Pages, styles, sitemap and robots.txt
├── components/    The reading trail and the project demos
├── journey/       The 3D worlds, the camera and how they are drawn
├── data/          Resume and case studies: edit these to update the content
└── lib/           Lens and iris shaders, trail storage, puzzle rules, heatmap maths, drawing quality and search details
tests/             Puzzle and heatmap tests
```

## Credits

- Chess Openings pieces by Colin M.L. Burnett, CC BY-SA 3.0; its names and moves from [Lichess](https://github.com/lichess-org/chess-openings), CC0
- Chess pieces from [SVG Repo](https://www.svgrepo.com)
- The Baltoro Glacier: pictures from [Sentinel-2 cloudless](https://cloudless.eox.at) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016 & 2017), CC BY 4.0, relit; heights from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/); path © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL

## Contact

[GitHub](https://github.com/ali-awan-7359) · [LinkedIn](https://linkedin.com/in/muhammedaliawann) · [Website](https://ali-awan.vercel.app)
