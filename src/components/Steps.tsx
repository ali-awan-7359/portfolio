import Link from "next/link";
import Trek from "@/components/Trek";

/** The Steps world: the real Baltoro Glacier, and someone walking up it. Its shots are measured from the walker. */
export default function Steps() {
  return (
    <article className="place steps-world" data-gaze="Steps" data-next="Steps">
      <div className="scene-in">
        <div data-world="steps" data-road="24 28" data-shot="-34 24 -4 30 7 4 46" />
        <div data-world="steps" data-road="27 39" data-shot="-66 46 4 40 4 2 50" />
        <h3 className="wrap">Steps</h3>
      </div>
      <div className="scene-about wrap" data-world="steps" data-road="46 52" data-shot="-46 34 30 6 9 -26 46 0.95 0">
        <div className="about">
          <p>
            Steps is a free step counter I built for Android and iPhone, with Flutter, Kotlin and Swift. No ads, no
            account, no subscription.
          </p>
          <p>
            Your daily steps carry you along real routes at their real length, on ground made from satellite pictures.
            This is the 89 km walk to K2 Base Camp.
          </p>
          <p className="links">
            <a href="https://github.com/ali-awan-7359/Steps/releases/latest">Get it for Android</a>
            <Link href="/work/steps" transitionTypes={["pupil"]}>How I built it</Link>
            <a href="https://github.com/ali-awan-7359/Steps">Code</a>
          </p>
        </div>
      </div>
      <div className="scene-play" data-next="Walk to K2" data-world="steps" data-road="60 66" data-shot="-60 90 80 20 0 -10 50" data-play="1">
        <div className="scene-stage"><Trek /></div>
      </div>
      <div className="scene-out" data-world="steps" data-road="80 88.6" data-shot="-14 30 66 4 34 -60 50" />
    </article>
  );
}
