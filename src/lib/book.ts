import moves from "@/data/openings.json";

/** A move, where it goes from and to, what the opening is called once it's played (if that's new), and the replies. */
export type Move = [san: string, squares: string, name: string, next: Move[]];
/** Every first move, with everything that can follow. */
export const book = moves as Move[];

/** Squares count from a8, along each row, to h1. */
const square = (name: string) => (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;
export const ends = ([, squares]: Move): [from: number, to: number] => [square(squares.slice(0, 2)), square(squares.slice(2))];

export type Man = { id: number; piece: string; square: number; taken: boolean };
const START = [..."rnbqkbnrpppppppp"].map((piece, id) => ({ id, piece, square: id, taken: false }))
  .concat([..."PPPPPPPPRNBQKBNR"].map((piece, i) => ({ id: 16 + i, piece, square: 48 + i, taken: false })));

/** Where all 32 pieces are after some moves. */
export function menAfter(played: Move[]): Man[] {
  const men = START.map((man) => ({ ...man }));
  const on = (at: number) => men.find((man) => man.square === at && !man.taken);
  for (const move of played) {
    const [from, to] = ends(move);
    const man = on(from);
    if (!man) continue;
    // A pawn that moves sideways on to an empty square has taken the one it just passed.
    const passed = man.piece.toLowerCase() === "p" && from % 8 !== to % 8 ? (from & ~7) + (to % 8) : to;
    const lost = on(to) ?? on(passed);
    if (lost) lost.taken = true;
    man.square = to;
    // Castling moves the rook too.
    if (move[0].startsWith("O-O")) {
      const long = move[0].startsWith("O-O-O");
      const rook = on(long ? to - 2 : to + 1);
      if (rook) rook.square = long ? to + 1 : to - 1;
    }
  }
  return men;
}
