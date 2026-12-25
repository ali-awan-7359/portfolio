"use client";

import { useEffect, useReducer } from "react";
import { isGap, legalMoves, move, pawnsLeft, SOLUTION, squareName, START, type Board, type Piece } from "@/lib/puzzle";

type State = { board: Board; past: readonly Board[]; selected: number | null; playing: boolean };
type Action = { type: "press"; square: number } | { type: "undo" | "reset" | "solve" | "step" | "stop" };

const fresh: State = { board: START, past: [], selected: null, playing: false };

function apply(state: State, from: number, to: number): State {
  return { ...state, board: move(state.board, from, to), past: [...state.past, state.board], selected: null };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "press": {
      const { board, selected } = state;
      if (state.playing) return state;
      if (selected !== null && legalMoves(board, selected).includes(action.square)) {
        return apply(state, selected, action.square);
      }
      const own = board[action.square]?.[0] === "w" && action.square !== selected;
      return { ...state, selected: own ? action.square : null };
    }
    case "undo":
      return state.past.length
        ? { ...fresh, board: state.past[state.past.length - 1], past: state.past.slice(0, -1) }
        : state;
    case "reset":
      return fresh;
    case "solve":
      return { ...fresh, playing: true };
    case "stop":
      return { ...state, playing: false };
    case "step": {
      const next = SOLUTION[state.past.length];
      if (!state.playing || !next) return { ...state, playing: false };
      const after = apply(state, next[0], next[1]);
      return { ...after, playing: after.past.length < SOLUTION.length };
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

const SHAPES: Record<string, string> = {
  p: "M20 6a6 6 0 0 1 4 10.500c4 3 3 8 5 12.500H11c2-4.500 1-9.500 5-12.500A6 6 0 0 1 20 6ZM9 29h22v5H9Z",
  r: "M10 7h5v4h3V7h4v4h3V7h5v9l-3 2v11H13V18l-3-2ZM9 29h22v5H9Z",
  b: "M20 4a2.500 2.500 0 0 1 1.800 4.300C27 12 29 17 25 23l1 6H14l1-6c-4-6-2-11 3.200-14.700A2.500 2.500 0 0 1 20 4ZM9 29h22v5H9Z",
  n: "M14 6l4 3c8 0 12 7 11 20H12c0-6 6-8 6-12-3 0-5 3-8 3l-3-4 7-7ZM9 29h22v5H9Z",
};

export default function PuzzleDemo() {
  const [state, dispatch] = useReducer(reducer, fresh);
  const { board, past, selected, playing } = state;
  const targets = selected === null ? [] : legalMoves(board, selected);
  const left = pawnsLeft(board);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => dispatch({ type: "step" }), 550);
    return () => clearTimeout(timer);
  }, [playing, past.length]);

  let status = `${past.length} moves, ${left} ${left === 1 ? "pawn" : "pawns"} left`;
  if (left === 0) {
    status = past.length === SOLUTION.length
      ? "All four in 25 moves. It can't be done in fewer."
      : `All four in ${past.length} moves. The shortest way takes 25.`;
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
              {piece && (
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <path d={SHAPES[piece[1]]} fill={piece[0] === "w" ? "#fff" : "#14130f"} stroke="#14130f" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
      <div className="puzzle-side">
        <p className="status" aria-live={playing ? "off" : "polite"}>{status}</p>
        <button type="button" className="button" onClick={() => dispatch({ type: playing ? "stop" : "solve" })}>
          {playing ? "Stop" : "Show me how"}
        </button>
        <button type="button" className="link" disabled={!past.length || playing} onClick={() => dispatch({ type: "undo" })}>Undo</button>
        <button type="button" className="link" disabled={!past.length} onClick={() => dispatch({ type: "reset" })}>Reset</button>
      </div>
    </div>
  );
}
