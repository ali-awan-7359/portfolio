<div align="center">

# Portfolio

The personal portfolio of **Muhammad Ali Awan**, full-stack developer.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

**[Visit the live site](https://portfolio-nu-weld-1cz43ba4ts.vercel.app)**

[![An eye with Muhammad Ali Awan's name in the pupil](src/app/opengraph-image.jpg)](https://portfolio-nu-weld-1cz43ba4ts.vercel.app)

</div>

My final year project tracked eyes through a webcam to help detect dyslexia, so this site opens on an eye. The iris is drawn live by a WebGL shader, the headline sits in the pupil, and scrolling takes you through it.

The page also borrows the way eye-tracking studies draw reading. Your cursor stands in for your eyes: each pause leaves a circle, and at the end the page shows you how you read it. The trail never leaves your browser.

## What you can play with

| Section | Interaction |
| --- | --- |
| Opening | An iris that follows you, blinks when clicked and dilates as you scroll |
| Whole page | A live reading trail, and four eye colours that set the accent |
| Dyslexia project | An eye that follows you, calls left, center or right, and blinks |
| Elite Cars Sales OS | Send a pretend batch and see which emails are refused |
| Karakoram Trails | Scroll the name into the clouds, and change the time of day |
| 4 Pawn Puzzle | Play it, or watch the shortest solution (25 moves) |
| Contact | Build a message from tappable words, then press the pupil to send it on WhatsApp |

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
| `npm test` | Checks the puzzle rules and solution (needs Node.js 22.18 or later) |

## Project structure

```text
src/
├── app/           Page, layout and styles
├── components/    The reading trail and the project demos
├── data/          Resume content: edit this to update jobs, skills and links
└── lib/           Iris shader, trail storage and puzzle rules
tests/             Puzzle tests
```

## Contact

[GitHub](https://github.com/ali-awan-7359) · [LinkedIn](https://linkedin.com/in/muhammedaliawann)
