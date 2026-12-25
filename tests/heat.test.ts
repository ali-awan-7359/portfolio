import assert from "node:assert/strict";
import test from "node:test";
import { blur, share } from "../src/lib/heat.ts";

const above = { x: 0, y: 0, w: 400, h: 100 };
const below = { x: 0, y: 100, w: 400, h: 100 };

test("a look counts for the paragraph it's on, and leaks into the next one as the error grows", () => {
  const sharp = [share(200, 70, above, 10), share(200, 70, below, 10)];
  const rough = [share(200, 70, above, 60), share(200, 70, below, 60)];
  assert.ok(sharp[0] > 0.99 && sharp[1] < 0.01);
  assert.ok(rough[0] > rough[1] && rough[1] > 0.2);
  assert.ok(rough[0] + rough[1] <= 1);
});

test("blurring moves heat around without adding any", () => {
  const grid = new Float32Array(61 * 41);
  grid[20 * 61 + 30] = 5;
  const out = blur(grid, 61, 41, 4);
  assert.ok(Math.abs(out.reduce((a, b) => a + b) - 5) < 0.05);
  assert.equal(out.indexOf(Math.max(...out)), 20 * 61 + 30);
});
