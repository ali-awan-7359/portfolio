import Link from "next/link";
import GazeDemo from "@/components/GazeDemo";

/** The Gaze world: a curved wall of writing, with a page to read hanging in front of it. */
export default function Gaze() {
  return (
    <article className="place gaze-world" data-gaze="Gaze" data-next="Gaze">
      <div className="scene-in">
        <div data-world="gaze" data-road="0 0" data-shot="-70 6 34 -128 9 -24 58" />
        <div data-world="gaze" data-road="0 0" data-shot="46 22 214 -4 2 0 56" />
        <h3 className="wrap">Gaze</h3>
      </div>
      <div className="scene-about wrap" data-world="gaze" data-road="0 0" data-shot="62 -20 98 -34 1 4 50 0.95 0">
        <div className="about">
          <p>
            Analytics can tell you someone opened a page, but not whether they read it. Gaze turns an ordinary webcam
            into a reading heatmap for any website, with one script tag.
          </p>
          <p>
            Readers choose to take part, and the video never leaves their browser. Here your cursor stands in for your
            eyes. The real one learns yours from 13 dots.
          </p>
          <p className="links">
            <Link href="/work/gaze" transitionTypes={["pupil"]}>How I built it</Link>
            <a href="https://gaze-roan-pi.vercel.app/try">Try it with your webcam</a>
            <a href="https://github.com/ali-awan-7359/gaze">Code</a>
          </p>
        </div>
      </div>
      <div className="scene-play" data-next="See what you read" data-world="gaze" data-road="0 0" data-shot="0 0 200 0 0 0 34" data-play="1">
        <div className="scene-stage"><GazeDemo /></div>
      </div>
      <div className="scene-out" data-world="gaze" data-road="0 0" data-shot="-128 24 176 22 -4 -10 54" />
    </article>
  );
}
