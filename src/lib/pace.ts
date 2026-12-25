/**
 * Decides how finely a picture can be drawn. Level 0 is the finest. It steps down only when the screen is
 * really falling behind, never for one bad second, and steps back up once things have been smooth for a while.
 * Levels up to `sharp` look much the same. Past those the picture blurs, so if that turns out no faster, something
 * else is slowing the computer down, and it goes straight back.
 */
export function createPace(levels: number, start: number, sharp: number) {
  let level = Math.min(start, levels - 1);
  let last = 0, spent = 0, slow = 0, smooth = 0;
  // Every step down doubles how long it waits before trying the finer picture again.
  let patience = 3;
  let gaps: number[] = [];
  // The seconds since the last step down, how fast it was before it, and how long to leave things alone.
  let tried: number[] | null = null;
  let before = 0, rest = 0, resting = 10;

  return {
    /** Call once a frame. While `busy`, something else is hogging the computer, so only a crawl counts. */
    tick(time: number, busy: boolean) {
      const gap = time - last;
      last = time;
      if (gap > 400) return level;
      gaps.push(gap);
      spent += gap;
      if (spent < 1000) return level;

      // The quickest frames show how fast the screen itself refreshes, which isn't always 60 times a second.
      const refresh = Math.min(60, 1000 / gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 10)]);
      const rate = (1000 * gaps.length) / spent;
      gaps = [];
      spent = 0;
      if (tried) {
        tried.push(rate);
        if (tried.length < 3) return level;
        // The first second goes on changing size, so it isn't counted.
        const helped = (tried[1] + tried[2]) / 2 > before * 1.1;
        tried = null;
        slow = smooth = 0;
        if (!helped) {
          level--;
          rest = resting;
          resting = Math.min(resting * 2, 80);
          return level;
        }
      }
      if (rest > 0) {
        rest--;
        return level;
      }
      const struggling = rate < (busy ? 25 : Math.max(35, refresh * 0.82));
      slow = struggling ? slow + 1 : 0;
      smooth = !busy && rate > Math.max(38, refresh * 0.94) ? smooth + 1 : 0;
      if (slow >= 2 && level < levels - 1) {
        level++;
        slow = 0;
        tried = level > sharp ? [] : null;
        before = rate;
        patience = Math.min(patience * 2, 120);
      } else if (smooth >= patience && level > 0) {
        level--;
        smooth = 0;
      }
      return level;
    },
  };
}
