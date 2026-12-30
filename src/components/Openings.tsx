import Link from "next/link";
import OpeningDemo from "@/components/OpeningDemo";

/** The Chess Openings world: a tree grown from the opening book. Here data-road is how many moves deep the tree has grown. */
export default function Openings() {
  return (
    <article className="place openings-world" data-gaze="Chess Openings" data-next="Chess Openings">
      <div className="scene-in">
        <div data-world="openings" data-road="0 2.5" data-shot="26 11 92 -6 34 -80 56" />
        <div data-world="openings" data-road="2.5 9.5" data-shot="-14 50 74 0 66 -140 62" />
        <h3 className="wrap">Chess Openings</h3>
      </div>
      <div className="scene-about wrap" data-world="openings" data-road="9.5 9.5" data-shot="-92 46 96 -62 58 -120 54 0.95 0">
        <div className="about">
          <p>
            Chess Openings teaches you how games of chess begin, with 3,865 named lines to practise. Then you can play
            twelve bots or a friend, and have every move reviewed. It&rsquo;s all free, with no account.
          </p>
          <p>
            Every branch of this tree is a real move from the opening book, and every blossom is where a line ends. The
            whole book keeps growing well past this.
          </p>
          <p className="links">
            <a href="https://chessopens.vercel.app">Learn an opening</a>
            <Link href="/work/chess-openings" transitionTypes={["pupil"]}>How I built it</Link>
            <a href="https://github.com/ali-awan-7359/chessOpenings">Code</a>
          </p>
        </div>
      </div>
      <div className="scene-play" data-next="Play an opening" data-world="openings" data-road="9.5 9.5" data-shot="0 130 180 0 0 0 44" data-play="1">
        <div className="scene-stage"><OpeningDemo /></div>
      </div>
      <div className="scene-out" data-world="openings" data-road="9.5 9.5" data-shot="46 104 -20 -10 104 -150 62" />
    </article>
  );
}
