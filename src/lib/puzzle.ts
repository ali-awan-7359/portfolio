// Rules from github.com/ali-awan-7359/4PawnPuzzle.
// Rank 5 is missing, and so are a1, b1 and c1, so only the knight can reach the pawns.

export type Piece = "bp" | "wb" | "wr" | "wp" | "wn";
export type Board = readonly (Piece | null)[];

export const COLS = 4;
export const ROWS = 6;

export const START: Board = [
  "bp", "bp", "bp", "bp",
  null, null, null, null,
  "wb", "wb", "wb", "wb",
  "wr", "wr", "wr", "wr",
  "wp", "wp", "wp", null,
  null, null, null, "wn",
];

/** Shortest possible solution, found with a breadth-first search. */
export const SOLUTION =
  "d3d2 c3d3 b3c3 b2b3 d1b2 d2d1 d3d2 c4d3 c3c4 d4c3 c4d4 b2c4 c4d6 d6c4 c4b6 b6c4 c4b2 d3c4 b2d3 c3b2 b4c3 d3b4 b4c6 c6b4 b4a6"
    .split(" ")
    .map((move) => [cell(move.slice(0, 2)), cell(move.slice(2))] as const);

function cell(name: string) {
  return (ROWS - Number(name[1])) * COLS + "abcd".indexOf(name[0]);
}

export function squareName(i: number) {
  return "abcd"[i % COLS] + (ROWS - Math.floor(i / COLS));
}

export function isGap(i: number) {
  const row = Math.floor(i / COLS);
  return row === 1 || (row === 5 && i % COLS < 3);
}

const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const KNIGHT = [[2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1]];

export function legalMoves(board: Board, from: number): number[] {
  const piece = board[from];
  if (!piece || piece[0] !== "w") return [];
  const row = Math.floor(from / COLS);
  const col = from % COLS;
  const moves: number[] = [];

  const at = (dr: number, dc: number) => {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return -1;
    const i = r * COLS + c;
    return isGap(i) ? -1 : i;
  };

  if (piece === "wn") {
    for (const [dr, dc] of KNIGHT) {
      const i = at(dr, dc);
      if (i >= 0 && board[i]?.[0] !== "w") moves.push(i);
    }
  } else if (piece === "wp") {
    const ahead = at(-1, 0);
    if (ahead >= 0 && !board[ahead]) moves.push(ahead);
    for (const dc of [-1, 1]) {
      const i = at(-1, dc);
      if (i >= 0 && board[i] === "bp") moves.push(i);
    }
  } else {
    for (const [dr, dc] of piece === "wb" ? DIAGONAL : STRAIGHT) {
      for (let step = 1; ; step++) {
        const i = at(dr * step, dc * step);
        if (i < 0 || board[i]?.[0] === "w") break;
        moves.push(i);
        if (board[i]) break;
      }
    }
  }
  return moves;
}

export function move(board: Board, from: number, to: number): Board {
  const next = [...board];
  next[to] = next[from];
  next[from] = null;
  return next;
}

export const pawnsLeft = (board: Board) => board.filter((p) => p === "bp").length;
