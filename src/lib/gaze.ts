// A tiny store for the visitor's "gaze". The cursor stands in for the eyes:
// whenever it rests, that rest is recorded as a fixation. Nothing leaves the page.

export type Fixation = {
  section: string;
  /** Horizontal position as a fraction of the section's width. */
  fx: number;
  /** Vertical position as a fraction of the section's height. */
  fy: number;
  ms: number;
};

type State = { fixations: readonly Fixation[]; visible: boolean };

const initial: State = { fixations: [], visible: true };
let state = initial;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export const gaze = {
  get: () => state,
  getServer: () => initial,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  add: (fixation: Fixation) => set({ fixations: [...state.fixations, fixation] }),
  clear: () => set({ fixations: [] }),
  toggle: () => set({ visible: !state.visible }),
};
