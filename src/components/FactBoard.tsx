"use client";

import { useEffect, useState } from "react";
import { rowsNeeded, shuffle, toLetters } from "@/lib/board";
import { FACTS } from "@/lib/facts";
import { Letters, useColumns } from "./Letters";

/** An airport departure board that flips to another fact every 6 seconds, or stays on the first one. */
export function FactBoard({ justOne }: { justOne?: boolean }) {
  const [facts] = useState(() => shuffle(FACTS));
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const columns = useColumns();

  useEffect(() => {
    if (paused || justOne) return;
    const timer = setInterval(() => setTurn((t) => t + 1), 6000);
    return () => clearInterval(timer);
  }, [paused, justOne]);

  const fact = facts[turn % facts.length];
  const rows = rowsNeeded(FACTS, columns);

  return (
    <section aria-label={justOne ? "A fact to read while you wait" : "Facts to read while you wait"} className="night rounded-xl border border-rule bg-paper p-3 text-ink sm:p-5">
      <p className="sr-only">
        {fact.kind}: {fact.text}
      </p>
      <Letters
        letters={toLetters(fact, columns, rows)}
        before={toLetters(turn > 0 ? facts[(turn - 1) % facts.length] : undefined, columns, rows)}
        turn={turn}
        columns={columns}
        headed
      />
      <div className="mt-3 font-mono text-sm sm:mt-4 sm:flex sm:items-start sm:justify-between sm:gap-4">
        <p className="wrap-anywhere min-h-14 min-w-0 py-2 text-muted sm:min-h-0">
          Source:{" "}
          <a href={fact.url} target="_blank" rel="noreferrer" className="text-link py-1 text-ink">
            {fact.source}
          </a>
          , {fact.undated ? `undated, checked ${fact.year}` : fact.year}
        </p>
        {justOne ? null : (
          <button type="button" onClick={() => setPaused(!paused)} className="btn-plain w-full sm:w-24 sm:shrink-0">
            {paused ? "Resume" : "Pause"}
          </button>
        )}
      </div>
    </section>
  );
}
