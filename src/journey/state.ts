/** How warm each part of the page being read is, 0 to 1, row by row. */
export type Heat = { warm: Float32Array; w: number; h: number };

export type Game = { pieces: { id: number; square: number; taken: boolean }[]; selected: number | null; targets: number[] };

/** What the page and the world behind it tell each other. */
export const journey = {
  /** The world has been built and is on screen. */
  on: false,
  /** The time of day over the Karakoram world. */
  hour: 16.5,
  /** How solid the name in the valley is. It waits until the headline has gone. */
  title: 0,
  /** The link the moon settles behind at the end, and whether someone is about to press it. */
  button: null as HTMLElement | null,
  /** The chess puzzle as it stands, for the giant board to copy. */
  game: { pieces: [], selected: null, targets: [] } as Game,
  /** Finds the square of the giant piece under a click. Null unless the board is laid out to play on. */
  pick: null as ((x: number, y: number) => number | null) | null,
  /** The page someone is reading, for the giant one to copy. */
  heat: null as Heat | null,
  /** Someone is playing with a world, so everything else keeps off it. */
  quiet: false,
  /** Asks for a new frame. With reduced motion nothing is drawn until something changes. */
  redraw: () => {},
};
