"use client";

import { pushbackMoment } from "@/lib/pushback-example";
import { useAfter } from "@/lib/use-after";
import { Challenge } from "./Challenge";

/**
 * One weak claim being challenged, with made-up words. With `play`, the interviewer first asks the question, and a
 * second later goes for the claim, once. Without it, this shows how it ends.
 */
export function Moment({ play, children }: { play?: boolean; children?: React.ReactNode }) {
  const { question, answer, claim, followUp } = pushbackMoment;
  const waited = useAfter(1600);
  const challenged = !play || waited;
  const words = `headline ${play ? "text-[2.4rem] sm:text-6xl xl:text-[4.25rem]" : "text-3xl sm:text-4xl"}`;

  return (
    <>
      <div className="wall hero-wall flex flex-col justify-center">
        <p className="mb-3 font-mono text-sm font-bold">The interviewer</p>
        {/* Both are always there, so nothing moves when one takes the place of the other. */}
        <div className="grid *:[grid-area:1/1]">
          <p className={`${words} ${challenged ? `invisible ${play ? "asked-before" : ""}` : ""}`}>{question}</p>
          <p className={`${words} ${challenged ? "asked" : "invisible"}`}>{followUp}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="said hero-said flex-1 content-center">
          <p className="mb-3 font-mono text-sm text-muted">A made-up answer</p>
          <Challenge text={answer} claim={claim} shown={challenged} />
        </div>
        {children}
      </div>
    </>
  );
}
