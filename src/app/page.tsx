import Link from "next/link";
import type { ReactNode } from "react";
import Experience from "@/components/Experience";
import Chess from "@/components/Chess";
import EyeDemo from "@/components/EyeDemo";
import Gaze from "@/components/Gaze";
import GazeTrail from "@/components/GazeTrail";
import Hiring from "@/components/Hiring";
import Karakoram from "@/components/Karakoram";
import LensHero from "@/components/LensHero";
import Journey from "@/components/Journey";
import JsonLd from "@/components/JsonLd";
import PageTransition from "@/components/PageTransition";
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
        <LensHero>
          <h1>
            I&rsquo;m <span data-example="1500">Ali Awan</span>. I build{" "}
            <span data-example="600">full-stack</span> web apps, and I once taught a{" "}
            <span data-example="2400">webcam</span> to follow{" "}
            <span data-example="1000">eyes</span>.
          </h1>
        </LensHero>

        <Stop road="25 130" shot="30 14 -4 110 30 52 0" />

        <Chess />

        <Gaze />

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

        <Stop title="More things I&rsquo;ve made" road="1400 1800" shot="24 7 -6 90 22 56 0" />

        <section className="black">
          <Project
            lane="Dyslexia project"
            road="1800 1890"
            shot="24 9 5 110 34 58 0 0.72 0"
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
        </section>

        <Karakoram />

        <Stop title="What I work with" road="1980 2330" shot="22 7 -3 60 12 52 0.12" />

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
