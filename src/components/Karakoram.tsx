import Link from "next/link";
import Daylight from "@/components/Daylight";

/** The Karakoram world: the drive from the real site, below the real shape of Nanga Parbat. Its shots are measured from the car. */
export default function Karakoram() {
  return (
    <article className="place karakoram-world" data-gaze="Karakoram Trails" data-next="Karakoram Trails">
      <div className="scene-in">
        <div data-world="karakoram" data-road="4 30" data-shot="3 8.5 25 -4 19 -60 54" />
        <div data-world="karakoram" data-road="30 120" data-shot="-7 4 17 5 11 -40 56" />
        <h3 className="wrap">Karakoram Trails</h3>
      </div>
      <div className="scene-about wrap" data-world="karakoram" data-road="120 165" data-shot="9 3.2 12 -16 9 -40 54 0.95 0">
        <div className="about">
          <p>
            Karakoram Trails is a travel website for Luqman, who runs trips through northern Pakistan. Scrolling drives
            a car up the Karakoram Highway in 3D, and where the road forks, you choose which way to go.
          </p>
          <p>
            The mountains are real: their shapes come from public elevation data. A planner then turns your choices into
            a WhatsApp message he can answer.
          </p>
          <p className="links">
            <a href="https://tourism-website-five-chi.vercel.app">Take the drive</a>
            <Link href="/work/karakoram-trails" transitionTypes={["pupil"]}>How I built it</Link>
            <a href="https://github.com/ali-awan-7359/tourismWebsite">Code</a>
          </p>
        </div>
      </div>
      <div className="scene-play" data-next="Move the sun" data-world="karakoram" data-road="172 196" data-shot="16 10 34 -30 17 -60 56">
        <div className="scene-stage"><Daylight /></div>
      </div>
      <div className="scene-out" data-world="karakoram" data-road="196 300" data-shot="6 46 66 -14 18 -60 56" />
    </article>
  );
}
