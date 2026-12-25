import Link from "next/link";
import PuzzleDemo from "@/components/PuzzleDemo";

/**
 * A world of its own inside the journey. Here data-road is where the car stands on the board, and
 * data-shot is "eye x y z, look x y z, fov, left, right". The part with data-play has the board laid out to play on.
 */
export default function Chess() {
  return (
    <article id="work" className="place chess" data-gaze="4 Pawn Puzzle">
      <div className="scene-in">
        <div data-world="chess" data-road="29 22" data-shot="14.5 2.6 57 20.5 11.5 36 60" />
        <div data-world="chess" data-road="22 -8" data-shot="1 3.4 30 -0.5 9 -14 66" />
        <h3 className="wrap">4 Pawn Puzzle</h3>
      </div>
      <div className="scene-about wrap" data-world="chess" data-road="-8 -11" data-shot="-19 11 -52 9 6.5 -6 50 0.9 0">
        <div className="about">
          <p>
            Four black pawns wait on the far side of a board with a row missing. Only White moves, and only the knight
            can jump the gap. It starts boxed in, so first you have to dig it out.
          </p>
          <p>
            The shortest solution is 25 moves. The full version, in Next.js and TypeScript, has a solver that finds the
            quickest way out of whatever mess you&rsquo;ve made, or tells you there isn&rsquo;t one.
          </p>
          <p className="links">
            <Link href="/work/4-pawn-puzzle" transitionTypes={["pupil"]}>How I built it</Link>
            <a href="https://4pawnpuzzle.vercel.app">Full version</a>
            <a href="https://github.com/ali-awan-7359/4PawnPuzzle">Code</a>
          </p>
        </div>
      </div>
      <div className="scene-play" data-world="chess" data-road="-12 -12" data-shot="0 120 60 0 0 0 34" data-play="1">
        <div className="scene-stage">
          <p className="scene-hint">Your move. Pick a white piece, then where it should go.</p>
          <PuzzleDemo />
        </div>
      </div>
      <div className="scene-out" data-world="chess" data-road="-12 -12" data-shot="96 17 150 0 17 0 44" />
    </article>
  );
}
