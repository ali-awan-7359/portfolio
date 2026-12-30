/** The 3D worlds a project can have. Each is built in src/journey. */
export type WorldName = "chess" | "gaze" | "steps" | "dyslexia" | "karakoram";

/** Eye x y z, look x y z, field of view, and whether the thing to play with is laid out (1) or not (0). */
export type Pose = [number, number, number, number, number, number, number, number];

export type Scene = {
  world: WorldName;
  /** The button that lets you use it. */
  play: string;
  /** Where the camera flies on the way in, where it settles, and where it goes to play. */
  poses: [from: Pose, past: Pose, rest: Pose, play: Pose];
  /** Where whatever moves in the world starts, is when the camera settles, drifts on to, and is while playing. */
  road: [from: number, rest: number, on: number, play: number];
};

type Show = {
  /** A sentence or two beside the picture. */
  line: string;
  scene?: Scene;
};

/**
 * How projects look on the home page, by slug. A project with nothing here still gets its frame on the film, with the
 * lead from its case study and the picture in public/images/work.
 */
export const show: Record<string, Show> = {
  gaze: {
    line: "Turns an ordinary webcam into a reading heatmap for any website. Readers choose to take part, and the video never leaves their browser.",
    scene: {
      world: "gaze",
      play: "See what you read",
      poses: [[-70, 6, 34, -128, 9, -24, 58, 0], [46, 22, 214, -4, 2, 0, 56, 0], [62, -20, 98, -34, 1, 4, 50, 0], [0, 0, 200, 0, 0, 0, 34, 1]],
      road: [0, 0, 0, 0],
    },
  },
  steps: {
    line: "A free step counter for Android and iPhone. Your daily steps carry you along real routes at their real length, like the 89 km to K2 Base Camp.",
    scene: {
      world: "steps",
      play: "Walk to K2",
      poses: [[-34, 24, -4, 30, 7, 4, 46, 0], [-66, 46, 4, 40, 4, 2, 50, 0], [-46, 34, 30, 6, 9, -26, 46, 0], [-60, 90, 80, 20, 0, -10, 50, 1]],
      road: [43, 46, 52, 60],
    },
  },
  "dyslexia-eye-tracking": {
    line: "My final year project: it tracks a reader’s eyes through a webcam and uses machine learning to help detect dyslexia.",
    scene: {
      world: "dyslexia",
      play: "Hold the letters still",
      poses: [[-5, 3, 190, 5, 13, 130, 60, 0], [4, 10, 122, 0, 23, -40, 56, 0], [8, 17, 74, -47, 19, -40, 54, 0], [0, 26, 90, 0, 26, -40, 36, 1]],
      road: [0, 96, 112, 112],
    },
  },
  "karakoram-trails": {
    line: "A travel website you drive through in 3D, up the Karakoram Highway, for a guide who lives in Skardu.",
    scene: {
      world: "karakoram",
      play: "Move the sun",
      poses: [[3, 8.5, 25, -4, 19, -60, 54, 0], [-7, 4, 17, 5, 11, -40, 56, 0], [8, 4.2, 21, -34, 12, -35, 54, 0], [16, 10, 34, -30, 17, -60, 56, 0]],
      road: [4, 120, 165, 184],
    },
  },
  "4-pawn-puzzle": {
    line: "Four black pawns on a board with a row missing, and only the knight can jump the gap. The shortest solution is 25 moves.",
    scene: {
      world: "chess",
      play: "Play the puzzle",
      poses: [[14.5, 2.6, 57, 20.5, 11.5, 36, 60, 0], [1, 3.4, 30, -0.5, 9, -14, 66, 0], [-19, 11, -52, 9, 6.5, -6, 50, 0], [0, 120, 60, 0, 0, 0, 34, 1]],
      road: [29, -8, -11, -12],
    },
  },
};
