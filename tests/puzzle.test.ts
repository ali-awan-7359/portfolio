import assert from "node:assert/strict";
import { test } from "node:test";
import { legalMoves, move, pawnsLeft, SOLUTION, START } from "../src/lib/puzzle.ts";

test("the built-in solution is legal and captures every pawn on its last move", () => {
  let board = START;
  for (const [from, to] of SOLUTION) {
    assert.ok(pawnsLeft(board) > 0);
    assert.ok(legalMoves(board, from).includes(to), `${from} to ${to} is illegal`);
    board = move(board, from, to);
  }
  assert.equal(SOLUTION.length, 25);
  assert.equal(pawnsLeft(board), 0);
});

test("the knight starts boxed in and black never moves", () => {
  assert.deepEqual(legalMoves(START, 23), []);
  assert.deepEqual(legalMoves(START, 0), []);
});
