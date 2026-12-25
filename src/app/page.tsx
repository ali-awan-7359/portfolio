import type { ReactNode } from "react";
import Controls from "@/components/Controls";
import CopyEmail from "@/components/CopyEmail";
import Experience from "@/components/Experience";
import EyeDemo from "@/components/EyeDemo";
import GazeTrail from "@/components/GazeTrail";
import MountainDemo from "@/components/MountainDemo";
import PuzzleDemo from "@/components/PuzzleDemo";
import ReadingReport from "@/components/ReadingReport";
import SalesDemo from "@/components/SalesDemo";
import Skills from "@/components/Skills";
import { contact } from "@/data/resume";

function Project(props: { lane: string; title: string; links: [string, string][]; demo: ReactNode; children: ReactNode }) {
  return (
    <article className="project wrap" data-gaze={props.lane}>
      <div className="about">
        <h3>{props.title}</h3>
        {props.children}
        <p className="links">
          {props.links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </p>
      </div>
      <div className="demo">{props.demo}</div>
    </article>
  );
}

export default function Home() {
  return (
    <>
      <a className="skip" href="#experience">Skip to experience</a>
      <header className="wrap">
        <a className="name" href="#top">Muhammad Ali Awan</a>
        <nav aria-label="Main">
          <a href="#experience">Experience</a>
          <a href="#work">Work</a>
          <a href="#contact">Contact</a>
        </nav>
        <Controls />
      </header>

      <main id="top">
        <section className="hero wrap" data-gaze="Intro">
          <h1>
            I&rsquo;m <span data-example="1500">Ali</span>. I build{" "}
            <span data-example="700">full-stack</span> web apps, and I once taught a{" "}
            <span data-example="2600">webcam</span> to follow{" "}
            <span data-example="1100">eyes</span>.
          </h1>
          <div className="hero-foot">
            <p>
              I&rsquo;m a software engineer at Vereon Nexus, working in TypeScript, Next.js and Kotlin. Before that I built
              AI tools, ran projects and spent a year in the US as an exchange student.
            </p>
            <p className="key">
              The blue circles are how eye-tracking studies draw reading: a circle for each pause, bigger the longer
              it lasts. Here your cursor stands in for your eyes. On a phone, it&rsquo;s wherever you stop scrolling.
            </p>
          </div>
        </section>

        <section id="experience" className="wrap band" data-gaze="Experience">
          <h2>Where I&rsquo;ve been</h2>
          <Experience />
        </section>

        <section id="work" aria-labelledby="work-title">
          <h2 id="work-title" className="wrap">Things I&rsquo;ve made</h2>

          <Project
            lane="Dyslexia project"
            title="Spotting dyslexia with a webcam"
            links={[["Early gaze-tracking script", "https://github.com/ali-awan-7359/eyegazeFYP"]]}
            demo={<EyeDemo />}
          >
            <p>
              My final year project at COMSATS: a system that tracks the eyes through an ordinary webcam and uses machine
              learning to help detect dyslexia.
            </p>
            <p>
              The first step was working out which way an eye is pointing. This one does what my early script did: it
              calls left, center or right, and notices a blink. Press and hold to shut it.
            </p>
          </Project>

          <Project
            lane="Sales OS"
            title="Elite Cars Sales OS"
            links={[["Code", "https://github.com/ali-awan-7359/elitecarsmyCRM"]]}
            demo={<SalesDemo />}
          >
            <p>
              A research and outreach tool for a chauffeur company. It finds registered businesses in 18 towns through
              the Companies House API, scores them, looks for contact details and sends email in slow, polite batches.
            </p>
            <p>
              The part I care about is what it refuses to do. The exclusion list is checked again at the moment of
              sending, and an address it isn&rsquo;t sure about is held back. Tick a few boxes and send.
            </p>
          </Project>

          <Project
            lane="Karakoram Trails"
            title="Karakoram Trails"
            links={[
              ["Visit the site", "https://tourism-website-five-chi.vercel.app"],
              ["Code", "https://github.com/ali-awan-7359/tourismWebsite"],
            ]}
            demo={<MountainDemo />}
          >
            <p>
              A website for Luqman, who shows people around northern Pakistan: Hunza, Passu, Skardu and Fairy Meadows.
              Built with Next.js and Motion, it opens on film of the mountains and lets them do the selling.
            </p>
            <p>These are the Passu Cones. Drag the sun across them.</p>
          </Project>

          <Project
            lane="4 Pawn Puzzle"
            title="4 Pawn Puzzle"
            links={[
              ["Full version", "https://4pawnpuzzle.vercel.app"],
              ["Code", "https://github.com/ali-awan-7359/4PawnPuzzle"],
            ]}
            demo={<PuzzleDemo />}
          >
            <p>
              A chess puzzle on a board with holes in it. Capture all four black pawns. Only White moves, and only the
              knight can jump the gap, so first you have to dig it out.
            </p>
            <p>The board and its move rules are written from scratch in React. The shortest solution is 25 moves.</p>
          </Project>
        </section>

        <section className="wrap band" data-gaze="Skills">
          <h2>What I work with</h2>
          <Skills />
        </section>

        <section id="contact" className="contact" data-gaze="Contact">
          <div className="wrap">
            <ReadingReport />
            <div className="write">
              <h2>Your turn to write</h2>
              <p>If you have a project or a role in mind, email is the best way to reach me.</p>
              <a className="email" href={`mailto:${contact.email}`}>{contact.email}</a>
              <CopyEmail email={contact.email} />
              <p className="links">
                <a href={contact.github}>GitHub</a>
                <a href={contact.linkedin}>LinkedIn</a>
              </p>
            </div>
          </div>
        </section>
      </main>
      <GazeTrail />
    </>
  );
}
