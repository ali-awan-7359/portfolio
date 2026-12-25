/**
 * How much of the foot of the picture is spoken for, in pixels: the part a phone's address bar covers,
 * and the sign for the next stage where the screen is too narrow for it to sit beside things.
 */
export const foot = (w: number, h: number) => ({
  hidden: Math.max(0, h - document.documentElement.clientHeight),
  sign: h <= 500 || w > 1240 ? 0 : w > 860 ? 120 : 68,
});
