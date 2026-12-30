import type { Scene, WorldName } from "@/data/show";

/** How warm each part of the page being read is, 0 to 1, row by row. */
export type Heat = { warm: Float32Array; w: number; h: number };

export type Game = { pieces: { id: number; square: number; taken: boolean }[]; selected: number | null; targets: number[] };

/** The sentence that won't hold still. */
export const SENTENCE = ["Reading", "is", "hard", "work", "when", "the", "letters", "will", "not", "hold", "still"];
/** How many words are held, and once they all are, how long that took and how often the reader went back. */
export type Held = { held: number; seconds: number; back: number };

/** What the page and the world behind it tell each other. */
export const journey = {
  /** The world has been built and is on screen. */
  on: false,
  /** How finely the world is drawn just now. 0 is the finest. */
  level: 1,
  /** The other worlds are still being built, which slows everything down for a moment. */
  busy: false,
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
  /** The dyslexia sentence: where someone is looking (-1 to 1, up is positive), whether it's been told to stay still, and who to tell. */
  words: { look: null as { x: number; y: number } | null, still: false, reset: false, tell: (() => {}) as (news: Held) => void },
  /** The walk to K2: how many steps a day, and how many kilometres of it the walker has done. */
  trek: { steps: 8000, km: 0 },
  /** The project being shown: what to call it, its world if it has one, the worlds to build first, and whether someone is playing. */
  show: { name: "", scene: undefined as Scene | undefined, near: [] as WorldName[], play: false },
  /** Someone is playing with a world, so everything else keeps off it. */
  quiet: false,
  /** Asks for a new frame. With reduced motion nothing is drawn until something changes. */
  redraw: () => {},
};
