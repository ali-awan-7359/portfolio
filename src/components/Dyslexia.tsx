import Link from "next/link";
import HoldStill from "@/components/HoldStill";

/** The dyslexia world: giant solid letters on bright paper, and a sentence that won't hold still. */
export default function Dyslexia() {
  return (
    <article className="place dyslexia-world" data-gaze="Dyslexia project" data-next="Spotting dyslexia">
      <div className="scene-in">
        <div data-world="dyslexia" data-road="0 34" data-shot="-5 3 190 5 13 130 60" />
        <div data-world="dyslexia" data-road="34 96" data-shot="4 10 122 0 23 -40 56" />
        <h3 className="wrap">Spotting dyslexia<br />with a webcam</h3>
      </div>
      <div className="scene-about wrap" data-world="dyslexia" data-road="96 112" data-shot="8 17 74 -47 19 -40 54">
        <div className="about">
          <p>
            My final year project at COMSATS: a system that tracks the eyes through an ordinary webcam and uses machine
            learning to help detect dyslexia.
          </p>
          <p>
            Letters don&rsquo;t dance on the page for everyone with dyslexia. This is my picture of the effort: every
            word takes work to hold still.
          </p>
          <p className="links">
            <Link href="/work/dyslexia-eye-tracking" transitionTypes={["pupil"]}>How I built it</Link>
            <a href="https://github.com/ali-awan-7359/eyegazeFYP">Early gaze-tracking script</a>
          </p>
        </div>
      </div>
      <div className="scene-play" data-next="Hold the letters still" data-world="dyslexia" data-road="112 112" data-shot="0 26 90 0 26 -40 36" data-play="1">
        <div className="scene-stage"><HoldStill /></div>
      </div>
      <div className="scene-out" data-world="dyslexia" data-road="112 150" data-shot="-66 40 96 6 16 -34 52" />
    </article>
  );
}
