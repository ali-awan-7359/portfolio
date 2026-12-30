"use client";

import { useEffect, useReducer, useRef } from "react";
import PieceIcon from "@/components/PieceIcon";
import { journey } from "@/journey/state";
import { isGap, legalMoves, move, pawnsLeft, SOLUTION, squareName, START, type Board, type Piece } from "@/lib/puzzle";

type Move = readonly [from: number, to: number];
type State = { moves: readonly Move[]; selected: number | null; playing: boolean; shown: boolean };
type Action = { type: "press"; square: number } | { type: "undo" | "reset" | "solve" | "step" | "stop" };

const fresh: State = { moves: [], selected: null, playing: false, shown: false };

const boardAfter = (moves: readonly Move[]) => moves.reduce<Board>((b, [from, to]) => move(b, from, to), START);

/** Every piece keeps its identity, so it can slide to its square. */
function piecesAfter(moves: readonly Move[]) {
  const pieces = START.flatMap((piece, square) => (piece ? [{ id: square, piece, square, taken: false }] : []));
  for (const [from, to] of moves) {
    const taken = pieces.find((p) => p.square === to && !p.taken);
    const mover = pieces.find((p) => p.square === from && !p.taken);
    if (taken) taken.taken = true;
    if (mover) mover.square = to;
  }
  return pieces;
}

function reducer(state: State, action: Action): State {
  const { moves, selected } = state;
  switch (action.type) {
    case "press": {
      if (state.playing) return state;
      const board = boardAfter(moves);
      if (!pawnsLeft(board)) return state;
      if (selected !== null && legalMoves(board, selected).includes(action.square)) {
        return { ...state, selected: null, moves: [...moves, [selected, action.square]] };
      }
      const own = board[action.square]?.[0] === "w" && action.square !== selected;
      return { ...state, selected: own ? action.square : null };
    }
    case "undo":
      return { ...state, selected: null, moves: moves.slice(0, -1) };
    case "reset":
      return fresh;
    case "solve":
      return { ...fresh, playing: true, shown: true };
    case "stop":
      return { ...state, playing: false };
    case "step": {
      const next = SOLUTION[moves.length];
      if (!state.playing || !next) return { ...state, playing: false };
      return { ...state, moves: [...moves, next], playing: moves.length + 1 < SOLUTION.length };
    }
  }
}

const NAMES: Record<Piece, string> = {
  bp: "black pawn",
  wb: "white bishop",
  wr: "white rook",
  wp: "white pawn",
  wn: "white knight",
};

const Icon = ({ d, solid }: { d: string; solid?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill={solid ? "currentColor" : "none"} stroke="currentColor" strokeWidth={solid ? 1 : 2} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/** With `hint`, a line beside the board says what to do next, and where to go once it's solved. */
export default function PuzzleDemo({ hint = false }: { hint?: boolean }) {
  const [state, dispatch] = useReducer(reducer, fresh);
  const { moves, selected, playing, shown } = state;
  const board = boardAfter(moves);
  const targets = selected === null ? [] : legalMoves(board, selected);
  const left = pawnsLeft(board);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => dispatch({ type: "step" }), 550);
    return () => clearTimeout(timer);
  }, [playing, moves.length]);

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const board = boardAfter(moves);
    journey.game = {
      pieces: piecesAfter(moves).map(({ id, square, taken }) => ({ id, square, taken })),
      selected,
      targets: selected === null ? [] : legalMoves(board, selected),
    };
    journey.redraw();
  }, [moves, selected]);

  // On the giant board, a click on a tall piece means that piece, not the square behind it.
  useEffect(() => {
    const stage = ref.current?.closest(".scene-stage");
    if (!stage) return;
    const press = (e: Event) => {
      if (!(e instanceof MouseEvent) || !e.detail || !journey.pick) return;
      if (e.target instanceof Element && e.target.closest(".controls, .scene-hint")) return;
      const square = journey.pick(e.clientX, e.clientY);
      if (square === null) return;
      e.stopPropagation();
      dispatch({ type: "press", square });
    };
    // Reaching the board by keyboard brings it into view.
    const arrive = () => {
      if (!journey.pick) stage.parentElement?.scrollIntoView({ block: "center" });
    };
    stage.addEventListener("click", press, true);
    stage.addEventListener("focusin", arrive);
    return () => {
      stage.removeEventListener("click", press, true);
      stage.removeEventListener("focusin", arrive);
    };
  }, []);

  let status = `${moves.length} moves, ${left} ${left === 1 ? "pawn" : "pawns"} left`;
  if (left === 0) {
    status = moves.length === SOLUTION.length
      ? "All four in 25 moves. It can't be done in fewer."
      : `All four in ${moves.length} moves. The shortest way takes 25.`;
  }

  // On a phone there's no room beside the board, so what to do next goes on it.
  let short = status;
  if (!playing && left && selected !== null) short = "Now pick where it should go.";
  else if (!playing && !moves.length) short = "Your move. Pick a white piece.";

  let line = "Your move. Pick a white piece, then where it should go.";
  if (left === 0) line = shown ? "That’s all four. Now you try it." : "You got all four.";
  else if (playing) line = "Watch closely. This is the shortest way out.";
  else if (selected !== null) line = "Now pick where it should go.";

  return (
    <>
      {hint && (
        <div className={left ? "scene-hint" : "scene-hint done"}>
          <p>{line}</p>
          {left === 0 && (
            <p className="after">
              <a href="https://4pawnpuzzle.vercel.app">Play the full version</a>
              <button type="button" onClick={() => dispatch({ type: "reset" })}>{shown ? "Try it here" : "Play again"}</button>
            </p>
          )}
        </div>
      )}
      <div ref={ref} className="puzzle">
        <div className="board" role="group" aria-label="4 Pawn Puzzle board">
          {board.map((piece, i) => {
            if (isGap(i)) return <span key={i} />;
            const target = targets.includes(i);
            const name = piece ? `, ${NAMES[piece]}` : "";
            return (
              <button
                key={i}
                type="button"
                className={`${(Math.floor(i / 4) + i) % 2 ? "dark" : "light"}${target ? " target" : ""}`}
                aria-label={`${squareName(i)}${name}${target ? ", can move here" : ""}`}
                aria-pressed={selected === i}
                onClick={() => dispatch({ type: "press", square: i })}
              >
              </button>
            );
          })}
          {piecesAfter(moves).map(({ id, piece, square, taken }) => (
            <span
              key={id}
              className={taken ? "piece taken" : "piece"}
              style={{ translate: `${(square % 4) * 100}% ${Math.floor(square / 4) * 100}%` }}
            >
              <PieceIcon piece={piece} />
            </span>
          ))}
        </div>
        {/* The score sits in the missing row, and the controls in the three missing squares. */}
        <p className="score" aria-live={playing ? "off" : "polite"}>
          <span className={hint ? "wide" : undefined}>{status}</span>
          {hint && <span className="slim">{short}</span>}
        </p>
        <div className="controls">
          <button type="button" onClick={() => dispatch({ type: playing ? "stop" : "solve" })}>
            <Icon d={playing ? "M7 6h3.5v12H7zM13.5 6H17v12h-3.5z" : "M8 5l11 7-11 7z"} solid />
            {playing ? "Stop" : "Show me"}
          </button>
          <button type="button" disabled={!moves.length || playing} onClick={() => dispatch({ type: "undo" })}>
            <Icon d="M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10" />
            Undo
          </button>
          <button type="button" disabled={!moves.length} onClick={() => dispatch({ type: "reset" })}>
            <Icon d="M19 12a7 7 0 1 1-2.2-5.1M17.5 3v4.5H13" />
            Reset
          </button>
        </div>
      </div>
    </>
  );
}
