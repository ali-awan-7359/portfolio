export type Box = { x: number; y: number; w: number; h: number };

/** Error function, Abramowitz and Stegun 7.1.26 */
function erf(x: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
}

/** The chance a look at (x, y) really landed in `box`, when it's only known to within `sigma`. */
export function share(x: number, y: number, box: Box, sigma: number) {
  const s = sigma * Math.SQRT2;
  const across = (from: number, to: number) => (erf(to / s) - erf(from / s)) / 2;
  return across(box.x - x, box.x + box.w - x) * across(box.y - y, box.y + box.h - y);
}

/** Gaussian blur of a w by h grid, one direction at a time. */
export function blur(grid: Float32Array, w: number, h: number, sigma: number) {
  const reach = Math.ceil(sigma * 3);
  const kernel = Array.from({ length: reach + 1 }, (_, i) => Math.exp(-(i * i) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI)));
  const pass = (from: Float32Array, step: number, other: number, length: number, lines: number) => {
    const to = new Float32Array(from.length);
    for (let line = 0; line < lines; line++) {
      for (let i = 0; i < length; i++) {
        const v = from[line * other + i * step];
        if (!v) continue;
        for (let j = Math.max(0, i - reach); j <= Math.min(length - 1, i + reach); j++) {
          to[line * other + j * step] += v * kernel[Math.abs(i - j)];
        }
      }
    }
    return to;
  };
  return pass(pass(grid, 1, w, w, h), w, 1, h, w);
}
