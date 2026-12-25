import Link from "next/link";
import type { ReactNode } from "react";
import Experience from "@/components/Experience";
import EyeDemo from "@/components/EyeDemo";
import GazeTrail from "@/components/GazeTrail";
import IrisHero from "@/components/IrisHero";
import JsonLd from "@/components/JsonLd";
import Mountain from "@/components/Mountain";
import PageTransition from "@/components/PageTransition";
import PuzzleDemo from "@/components/PuzzleDemo";
import ReadingReport from "@/components/ReadingReport";
import SalesDemo from "@/components/SalesDemo";
import SiteHeader from "@/components/SiteHeader";
import Skills from "@/components/Skills";
import TrailToggle from "@/components/TrailToggle";
import WriteToMe from "@/components/WriteToMe";
import { pageMetadata, person, site, website } from "@/lib/site";

export const metadata = pageMetadata({ path: "/", title: site.title, description: site.description });

function Project(props: { lane: string; slug: string; title: string; links: [string, string][]; demo: ReactNode; children: ReactNode }) {
  return (
    <article className="project wrap" data-gaze={props.lane}>
      <div className="about">
        <h3>{props.title}</h3>
        {props.children}
        <p className="links">
          <Link href={`/work/${props.slug}`} transitionTypes={["pupil"]}>How I built it</Link>
          {props.links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </p>
      </div>
      <div className="demo">{props.demo}</div>
    </article>
  );
}

export default function Home() {
  return (
    <PageTransition>
      <JsonLd graph={[website, person]} />
      <a className="skip" href="#experience">Skip to experience</a>
      <SiteHeader />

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
            I&rsquo;m Muhammad Ali Awan, a software engineer at Vereon Nexus, working in TypeScript, Next.js and Kotlin.
            Before that I built AI tools, ran projects and spent a year in the US as an exchange student.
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
            slug="dyslexia-eye-tracking"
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
            slug="elite-cars-sales-os"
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
              Keep going to try the road.
            </p>
            <p className="links">
              <Link href="/work/karakoram-trails" transitionTypes={["pupil"]}>How I built it</Link>
              <a href="https://tourism-website-five-chi.vercel.app">Visit the site</a>
              <a href="https://github.com/ali-awan-7359/tourismWebsite">Code</a>
            </p>
          </Mountain>

          <Project
            lane="4 Pawn Puzzle"
            slug="4-pawn-puzzle"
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
    </PageTransition>
  );
}
