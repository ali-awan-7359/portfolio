import Experience from "@/components/Experience";
import Chess from "@/components/Chess";
import Dyslexia from "@/components/Dyslexia";
import Gaze from "@/components/Gaze";
import GazeTrail from "@/components/GazeTrail";
import Hiring from "@/components/Hiring";
import Karakoram from "@/components/Karakoram";
import LensHero from "@/components/LensHero";
import Journey from "@/components/Journey";
import Onward from "@/components/Onward";
import Openings from "@/components/Openings";
import PageTransition from "@/components/PageTransition";
import ReadingReport from "@/components/ReadingReport";
import SiteHeader from "@/components/SiteHeader";
import Skills from "@/components/Skills";
import Steps from "@/components/Steps";
import Stop from "@/components/Stop";
import TrailToggle from "@/components/TrailToggle";
import WriteToMe from "@/components/WriteToMe";
import { pageMetadata, site } from "@/lib/site";

// It says the same things as the home page, so search engines are only sent there.
export const metadata = {
  ...pageMetadata({ path: "/drive", title: `The Drive | ${site.name}`, description: "The same portfolio as one long 3D drive, from dawn to moonlight, with a world for each project." }),
  robots: { index: false },
};

/** The long way round: the whole portfolio as one drive through a valley. */
export default function Drive() {
  return (
    <PageTransition>
      <a className="skip" href="#experience">Skip to experience</a>
      <SiteHeader drive />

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

        <section className="black wrap intro" data-gaze="About me" data-next="About me" data-road="130 230" data-shot="17 6 -5 50 8 50 0 0.95 0">
          <p>
            I&rsquo;m Muhammad Ali Awan, a full-stack software engineer working in TypeScript, Next.js and Kotlin, most recently at Vereon Nexus.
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

        <Steps />

        <Openings />

        <Dyslexia />

        <Karakoram />

        <Stop title="What I work with" road="1980 2330" shot="22 7 -3 60 12 52 0.12" />

        <section className="black wrap band" data-gaze="Skills" data-road="2330 2440" data-shot="21 7 -2 60 16 52 0.2 0.95 0">
          <Skills />
        </section>

        <section id="contact" className="contact black" data-gaze="Contact" data-next="How you read this page">
          <div className="wrap band" data-road="2440 2540" data-shot="20 5 -2 90 26 54 0.21 0.95 0">
            <ReadingReport />
          </div>
          <WriteToMe />
        </section>
        </Journey>
      </main>
      <Onward />
      <GazeTrail />
    </PageTransition>
  );
}
