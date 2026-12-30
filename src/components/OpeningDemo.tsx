"use client";

import { useEffect, useState } from "react";
import { book, ends, menAfter, type Move } from "@/lib/book";
import { journey } from "@/journey/state";

/** Choose moves, and the opening's name keeps up. Without 3D, there's a flat board. */
export default function OpeningDemo() {
  const [played, setPlayed] = useState<Move[]>([]);
  const last = played.at(-1);
  const replies = last ? last[3] : book;
  const name = played.findLast((move) => move[2])?.[2];
  const line = played.map(([san], i) => (i % 2 ? san : `${i / 2 + 1}. ${san}`)).join(" ");
  const lit: number[] = last ? ends(last) : [];
  const men = menAfter(played);

  // In 3D, the board and the tree behind it follow along.
  useEffect(() => {
    journey.book = played;
    journey.redraw();
  }, [played]);

  return (
    <div className="opening">
      <div className="opening-board" role="img" aria-label={line ? `The board after ${line}` : "A chess board at the start of a game"}>
        {Array.from({ length: 64 }, (_, i) => men.find((man) => man.square === i && !man.taken)?.piece).map((piece, i) => (
          <span key={i} data-dark={(Math.floor(i / 8) + i) % 2 || undefined} data-lit={lit.includes(i) || undefined}>
            {piece && (
              // eslint-disable-next-line @next/next/no-img-element -- small drawings that need no resizing
              <img src={`/images/pieces/${piece === piece.toUpperCase() ? "w" : "b"}${piece.toLowerCase()}.svg`} alt="" />
            )}
          </span>
        ))}
      </div>
      <div>
        <p className="opening-name" aria-live="polite">{name ?? "Pick a first move"}</p>
        <p className="opening-line">{line || "White to play"}</p>
        {replies.length ? (
          <p className="opening-moves">
            {replies.map((move) => <button key={move[0]} type="button" onClick={() => setPlayed([...played, move])}>{move[0]}</button>)}
          </p>
        ) : (
          <p>That&rsquo;s as far as this small copy goes. <a href="https://chessopens.vercel.app">The full book</a> keeps going.</p>
        )}
        <p className="opening-back">
          <button type="button" className="link" disabled={!played.length} onClick={() => setPlayed(played.slice(0, -1))}>Take back</button>
          <button type="button" className="link" disabled={!played.length} onClick={() => setPlayed([])}>Start again</button>
        </p>
      </div>
    </div>
  );
}
