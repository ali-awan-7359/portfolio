/** What the page and the world behind it tell each other. */
export const journey = {
  /** The world has been built and is on screen. */
  on: false,
  /** Where to take the light from, as a place on the road. Null leaves it to wherever the car is. */
  light: null as number | null,
  /** How solid the name in the valley is. It waits until the headline has gone. */
  title: 0,
  /** The link the moon settles behind at the end, and whether someone is about to press it. */
  button: null as HTMLElement | null,
};
