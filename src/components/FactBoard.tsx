"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { PHONE_COLUMNS, rowsNeeded, shuffle, toLetters, WIDE_COLUMNS } from "@/lib/board";
import { FACTS } from "@/lib/facts";

const wideScreen = () => window.matchMedia("(min-width: 40rem)");

function watchWidth(onChange: () => void) {
  const media = wideScreen();
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** An airport departure board that flips to another fact every 6 seconds. */
export function FactBoard() {
  const [facts] = useState(() => shuffle(FACTS));
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const columns = useSyncExternalStore(watchWidth, () => (wideScreen().matches ? WIDE_COLUMNS : PHONE_COLUMNS), () => PHONE_COLUMNS);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setTurn((t) => t + 1), 6000);
    return () => clearInterval(timer);
  }, [paused]);

  const fact = facts[turn % facts.length];
  const rows = rowsNeeded(columns);
  const letters = toLetters(fact, columns, rows);
  const before = toLetters(turn > 0 ? facts[(turn - 1) % facts.length] : undefined, columns, rows);

  return (
    <section aria-label="Facts to read while you wait" className="night rounded-xl border border-rule bg-paper p-3 text-ink sm:p-5">
      <p className="sr-only">
        {fact.kind}: {fact.text}
      </p>
      <div aria-hidden className="board">
        <div className="board-tiles" style={{ "--columns": columns } as React.CSSProperties}>
          {letters.map((letter, i) => (
            <Tile
              key={`${columns}-${i}`}
              turn={turn}
              letter={letter}
              before={before[i]}
              delay={(i % columns) * 14 + Math.floor(i / columns) * 60}
              yellow={i < columns}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 font-mono text-sm sm:mt-4 sm:flex sm:items-start sm:justify-between sm:gap-4">
        <p className="wrap-anywhere min-h-14 min-w-0 py-2 text-muted sm:min-h-0">
          Source:{" "}
          <a href={fact.url} target="_blank" rel="noreferrer" className="text-link py-1 text-ink">
            {fact.source}
          </a>
          , {fact.undated ? `undated, checked ${fact.year}` : fact.year}
        </p>
        <button type="button" onClick={() => setPaused(!paused)} className="btn-plain w-full sm:w-24 sm:shrink-0">
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
    </section>
  );
}

type TileProps = { turn: number; letter: string; before: string; delay: number; yellow: boolean };

/** One letter. When it changes, the top half of the old letter falls and the bottom half of the new one lands. */
function Tile({ turn, letter, before, delay, yellow }: TileProps) {
  return (
    <span className={`tile ${yellow ? "text-mark" : ""}`} style={{ "--delay": `${delay}ms` } as React.CSSProperties}>
      <span>{letter}</span>
      {letter !== before ? (
        <span key={turn} className="contents">
          <span className="tile-old">{before}</span>
          <span className="tile-fall">{before}</span>
          <span className="tile-land">{letter}</span>
        </span>
      ) : null}
    </span>
  );
}
