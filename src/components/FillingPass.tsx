"use client";

import { useEffect, useState } from "react";
import { randomLetter, wordsToLetters } from "@/lib/board";
import { useAfter } from "@/lib/use-after";
import { FactBoard } from "./FactBoard";
import { Letters, useColumns } from "./Letters";
import { fitName, Pass } from "./Pass";
import { OnSign, Sign } from "./Sign";

/** What the letters stop on. */
export type Found = { company: string; role: string; details: string };

type Props = {
  said: string; // what they said, typed or pasted
  spoken: boolean;
  found: Found | null; // null until the answer is here
  onFilled: () => void; // every field shows its real words
};

const LABEL = "font-mono text-sm text-muted";
const FLIP_EVERY = 380; // a letter needs up to 350 to turn
const NEXT_FIELD = 90; // one field settles this long after the one before it
const ALL_SETTLED = 530;
const SLOW = 5000;

/**
 * The boarding pass while we work out the company and the role. It has the same shape as PassForm, which comes next.
 * The letters are random until the answer is here, so nobody reads a guess as the real thing.
 */
export function FillingPass({ said, spoken, found, onFilled }: Props) {
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [slow, setSlow] = useState(false);
  const columns = useColumns();
  const second = useAfter(NEXT_FIELD, found ? "found" : "") ? found : null;
  const third = useAfter(NEXT_FIELD * 2, found ? "found" : "") ? found : null;

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!found) return;
    const timer = setTimeout(onFilled, still ? 0 : ALL_SETTLED);
    return () => clearTimeout(timer);
  }, [found, still, onFilled]);

  return (
    <>
      <Sign tuck className="pt-4 sm:pt-6">
        <div className="flex min-h-11 items-center">
          <p className="wrap-anywhere line-clamp-2 max-w-[80ch] text-sm">
            You {spoken ? "said" : "wrote"}: <q>{said}</q>
          </p>
        </div>
        <h1 className="headline mt-2 text-5xl sm:text-7xl">Filling it in</h1>
        <p role="status" className="mt-2 text-lg">Reading what you {spoken ? "said" : "wrote"}...</p>
      </Sign>
      <OnSign>
        {/* A phone shows only what is being filled in, so there is room for the fact. */}
        <div className="max-sm:[&_.pass-stub]:hidden!">
          <Pass
            stub={
              <>
                <p className={LABEL}>Resume (optional)</p>
                <p className="mt-1 text-lg">You can add it in a moment.</p>
              </>
            }
          >
            <p className={LABEL}>To</p>
            <div className="pass-input pass-name headline min-h-[1.3em]" style={fitName("Company name")}>
              {still ? null : <Flipping words={found && found.company} columns={12} />}
            </div>
            <div className="mt-5 grid gap-x-10 gap-y-4 sm:mt-8 sm:gap-y-6 lg:grid-cols-[1.3fr_1fr]">
              <div className="min-w-0">
                <p className={LABEL}>Role</p>
                <div className="pass-input mt-1 min-h-9">{still ? null : <Flipping words={second && second.role} columns={18} />}</div>
              </div>
              <div className="min-w-0 max-sm:hidden">
                <p className={LABEL}>Interview (optional, IST)</p>
                <div className="pass-input mt-1 min-h-9" />
              </div>
              <div className="min-w-0 lg:col-span-2">
                <p className={LABEL}>They want</p>
                <div className="pass-input mt-1 min-h-16">{still ? null : <Flipping key={columns} words={third && third.details} columns={columns} rows={2} />}</div>
              </div>
            </div>
          </Pass>
        </div>
        <div className="mt-4 mb-12 sm:mt-6">{slow ? <FactBoard justOne /> : null}</div>
      </OnSign>
    </>
  );
}

/** Letters that keep turning, always to random ones, until the real words are here. */
function Flipping({ words, columns, rows = 1 }: { words: string | null; columns: number; rows?: number }) {
  const [board, setBoard] = useState(() => {
    const letters = Array.from({ length: columns * rows }, randomLetter);
    return { turn: 0, letters, before: letters };
  });
  const waiting = words === null;

  // React runs this once the pass has slid into place. Turning letters during the slide would make both of them jerky.
  useEffect(() => {
    if (!waiting) return;
    let timer = setTimeout(function flip() {
      setBoard(({ turn, letters }) => ({
        turn: turn + 1,
        letters: letters.map((letter) => (Math.random() < 0.4 ? randomLetter() : letter)), // not all at once: that is slow on old phones
        before: letters,
      }));
      timer = setTimeout(flip, FLIP_EVERY);
    });
    return () => clearTimeout(timer);
  }, [waiting]);

  if (waiting) return <Letters {...board} columns={columns} quick />;
  return <Letters {...wordsToLetters(words, columns, rows)} before={board.letters} turn={board.turn + 1} quick />;
}
