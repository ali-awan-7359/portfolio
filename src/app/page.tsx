import type { ReactNode } from "react";
import Experience from "@/components/Experience";
import EyeDemo from "@/components/EyeDemo";
import GazeTrail from "@/components/GazeTrail";
import IrisHero from "@/components/IrisHero";
import IrisPicker from "@/components/IrisPicker";
import Mountain from "@/components/Mountain";
import PuzzleDemo from "@/components/PuzzleDemo";
import ReadingReport from "@/components/ReadingReport";
import SalesDemo from "@/components/SalesDemo";
import Skills from "@/components/Skills";
import TrailToggle from "@/components/TrailToggle";
import WriteToMe from "@/components/WriteToMe";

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
      <header className="black">
        <a className="name" href="#top">Muhammad Ali Awan</a>
        <nav aria-label="Main">
          <a href="#experience">Experience</a>
          <a href="#work">Work</a>
          <a href="#contact">Contact</a>
        </nav>
        <IrisPicker />
      </header>

      <main id="top">
        <IrisHero>
          <h1>
            I&rsquo;m <span data-example="1500">Ali</span>. I build{" "}
            <span data-example="600">full-stack</span> web apps, and I once taught a{" "}
            <span data-example="2400">webcam</span> to follow{" "}
            <span data-example="1000">eyes</span>.
          </h1>
        </IrisHero>

        <section className="black wrap intro" data-gaze="About me">
          <p>
            I&rsquo;m a software engineer at Vereon Nexus, working in TypeScript, Next.js and Kotlin. Before that I built
            AI tools, ran projects and spent a year in the US as an exchange student.
          </p>
          <div className="key">
            <p>
              Those circles are how eye-tracking studies draw reading: one for each pause, bigger the longer it lasts.
              Here your cursor stands in for your eyes. On a phone, it&rsquo;s wherever you stop scrolling.
            </p>
            <TrailToggle />
          </div>
        </section>

        <section id="experience" className="black wrap band" data-gaze="Experience">
          <h2>Where I&rsquo;ve been</h2>
          <Experience />
        </section>

        <section id="work" className="white" aria-labelledby="work-title">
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

          <Mountain>
            <h3>Karakoram Trails</h3>
            <p>
              A website for Luqman, who runs trips through northern Pakistan from Skardu. Scrolling drives a car up the
              Karakoram Highway through five stops, and a planner turns your choices into a WhatsApp message he can answer.
            </p>
            <p className="links">
              <a href="https://tourism-website-five-chi.vercel.app">Visit the site</a>
              <a href="https://github.com/ali-awan-7359/tourismWebsite">Code</a>
            </p>
          </Mountain>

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
            <p>
              The shortest solution is 25 moves. The full version, in Next.js and TypeScript, has a solver that finds
              the quickest way out of whatever mess you&rsquo;ve made, or tells you there isn&rsquo;t one.
            </p>
          </Project>
        </section>

        <section className="white" data-gaze="Skills">
          <div className="wrap band">
          <h2>What I work with</h2>
          <Skills />
          </div>
        </section>

        <section id="contact" className="contact black" data-gaze="Contact">
          <div className="wrap">
            <ReadingReport />
          </div>
          <WriteToMe />
        </section>
      </main>
      <GazeTrail />
    </>
  );
}
