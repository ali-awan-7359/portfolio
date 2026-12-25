import Link from "next/link";
import type { ReactNode } from "react";
import Experience from "@/components/Experience";
import Daylight from "@/components/Daylight";
import EyeDemo from "@/components/EyeDemo";
import GazeDemo from "@/components/GazeDemo";
import GazeTrail from "@/components/GazeTrail";
import Hiring from "@/components/Hiring";
import IrisHero from "@/components/IrisHero";
import Journey from "@/components/Journey";
import JsonLd from "@/components/JsonLd";
import PageTransition from "@/components/PageTransition";
import PuzzleDemo from "@/components/PuzzleDemo";
import ReadingReport from "@/components/ReadingReport";
import SiteHeader from "@/components/SiteHeader";
import Skills from "@/components/Skills";
import Stop from "@/components/Stop";
import TrailToggle from "@/components/TrailToggle";
import WriteToMe from "@/components/WriteToMe";
import { pageMetadata, person, site, website } from "@/lib/site";

export const metadata = pageMetadata({ path: "/", title: site.title, description: site.description });

function Project(props: { lane: string; road: string; shot: string; slug: string; title: string; links: [string, string][]; demo: ReactNode; children: ReactNode }) {
  return (
    <article className="project wrap" data-gaze={props.lane} data-road={props.road} data-shot={props.shot}>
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
        <Journey>
        <IrisHero>
          <h1>
            I&rsquo;m <span data-example="1500">Ali Awan</span>. I build{" "}
            <span data-example="600">full-stack</span> web apps, and I once taught a{" "}
            <span data-example="2400">webcam</span> to follow{" "}
            <span data-example="1000">eyes</span>.
          </h1>
        </IrisHero>

        <Stop road="25 130" shot="30 14 -4 110 30 52 0" />

        <section className="black wrap intro" data-gaze="About me" data-road="130 230" data-shot="17 6 -5 50 8 50 0 0.95 0">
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

        <Stop id="experience" title="Where I&rsquo;ve been" road="230 640" shot="20 7 -6 50 7 50 0" />

        <section className="black wrap band" data-gaze="Experience" data-road="640 800" data-shot="21 8 -7 45 7 50 0 1 0">
          <Experience />
        </section>

        <Stop id="hiring" title="Hiring? Look here." road="800 1190" shot="16 6 -4 40 3 50 0" />

        <Hiring />

        <Stop id="work" title="Things I&rsquo;ve made" road="1400 1800" shot="24 7 -6 90 22 56 0" />

        <section className="black">
          <Project
            lane="Gaze"
            road="1800 1860"
            shot="24 9 5 110 34 58 0 0.62 0.22"
            slug="gaze"
            title="Gaze"
            links={[
              ["Try it with your webcam", "https://gaze-roan-pi.vercel.app/try"],
              ["Code", "https://github.com/ali-awan-7359/gaze"],
            ]}
            demo={<GazeDemo />}
          >
            <p>
              Analytics can tell you someone opened a page, but not whether they read it. Gaze turns an ordinary webcam
              into a reading heatmap for any website, with one script tag.
            </p>
            <p>
              Readers choose to take part, and the video never leaves their browser. Here your cursor stands in for your
              eyes. The real one learns yours from 13 dots.
            </p>
          </Project>

          <Project
            lane="Dyslexia project"
            road="1860 1920"
            shot="24 9 5 110 34 58 0 0.22 0.62"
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
            lane="Karakoram Trails"
            road="1920 1980"
            shot="26 9 3 130 44 60 0 0.72 0"
            slug="karakoram-trails"
            title="Karakoram Trails"
            links={[
              ["Visit the site", "https://tourism-website-five-chi.vercel.app"],
              ["Code", "https://github.com/ali-awan-7359/tourismWebsite"],
            ]}
            demo={<Daylight />}
          >
            <p>
              The road you&rsquo;re on is the Karakoram Highway. I first built it for Luqman, who runs trips through
              northern Pakistan from Skardu. On his site, scrolling drives a car up it through five stops.
            </p>
            <p>
              A planner then turns your choices into a WhatsApp message he can answer. The photo is the real
              place, the valley behind it is mine, and the slider moves the sun over both.
            </p>
          </Project>

          <Project
            lane="4 Pawn Puzzle"
            road="1980 2040"
            shot="24 9 5 110 34 58 0 0.22 0.62"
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

        <Stop title="What I work with" road="2040 2330" shot="22 7 -3 60 12 52 0.12" />

        <section className="black wrap band" data-gaze="Skills" data-road="2330 2440" data-shot="21 7 -2 60 16 52 0.2 0.95 0">
          <Skills />
        </section>

        <section id="contact" className="contact black" data-gaze="Contact">
          <div className="wrap band" data-road="2440 2540" data-shot="20 5 -2 90 26 54 0.21 0.95 0">
            <ReadingReport />
          </div>
          <WriteToMe />
        </section>
        </Journey>
      </main>
      <GazeTrail />
    </PageTransition>
  );
}
