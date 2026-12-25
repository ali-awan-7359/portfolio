"use client";

import { useEffect, useReducer } from "react";
import PieceIcon from "@/components/PieceIcon";
import { isGap, legalMoves, move, pawnsLeft, SOLUTION, squareName, START, type Board, type Piece } from "@/lib/puzzle";

type Move = readonly [from: number, to: number];
type State = { moves: readonly Move[]; selected: number | null; playing: boolean };
type Action = { type: "press"; square: number } | { type: "undo" | "reset" | "solve" | "step" | "stop" };

const fresh: State = { moves: [], selected: null, playing: false };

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
      if (selected !== null && legalMoves(board, selected).includes(action.square)) {
        return { ...fresh, moves: [...moves, [selected, action.square]] };
      }
      const own = board[action.square]?.[0] === "w" && action.square !== selected;
      return { ...state, selected: own ? action.square : null };
    }
    case "undo":
      return { ...fresh, moves: moves.slice(0, -1) };
    case "reset":
      return fresh;
    case "solve":
      return { ...fresh, playing: true };
    case "stop":
      return { ...state, playing: false };
    case "step": {
      const next = SOLUTION[moves.length];
      if (!state.playing || !next) return { ...state, playing: false };
      return { ...fresh, moves: [...moves, next], playing: moves.length + 1 < SOLUTION.length };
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

export default function PuzzleDemo() {
  const [state, dispatch] = useReducer(reducer, fresh);
  const { moves, selected, playing } = state;
  const board = boardAfter(moves);
  const targets = selected === null ? [] : legalMoves(board, selected);
  const left = pawnsLeft(board);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => dispatch({ type: "step" }), 550);
    return () => clearTimeout(timer);
  }, [playing, moves.length]);

  let status = `${moves.length} moves, ${left} ${left === 1 ? "pawn" : "pawns"} left`;
  if (left === 0) {
    status = moves.length === SOLUTION.length
      ? "All four in 25 moves. It can't be done in fewer."
      : `All four in ${moves.length} moves. The shortest way takes 25.`;
  }

  return (
    <div className="puzzle">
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
      <div className="puzzle-side">
        <p className="status" aria-live={playing ? "off" : "polite"}>{status}</p>
        <button type="button" className="button" onClick={() => dispatch({ type: playing ? "stop" : "solve" })}>
          {playing ? "Stop" : "Show me how"}
        </button>
        <button type="button" className="link" disabled={!moves.length || playing} onClick={() => dispatch({ type: "undo" })}>Undo</button>
        <button type="button" className="link" disabled={!moves.length} onClick={() => dispatch({ type: "reset" })}>Reset</button>
      </div>
    </div>
  );
}
