"use client";

import { useState } from "react";
import { useReady } from "@/lib/ready";
import { PracticeQuestion } from "./PracticeQuestion";

type Props = { briefId: string | null; questions: string[]; savedReady?: number[]; isSample?: boolean };

/** The likely questions as a checklist: open one to practise it, tick it when your answer is ready. */
export function Checklist({ briefId, questions, savedReady, isSample }: Props) {
  const { ready, setReady } = useReady(briefId, questions, savedReady);
  // Only a tick made just now is animated, not the ones loaded from last time.
  const [justTicked, setJustTicked] = useState<number | null>(null);

  return (
    // Not a <Section>, because the rows use the full width.
    <section id="questions" aria-labelledby="questions-title" className="scroll-mt-6 print:border-t print:border-rule">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="questions-title" className="headline text-2xl print:text-[11pt]">Likely questions</h2>
        <p role="status" className="no-print font-mono text-sm">
          {ready.length} of {questions.length} ready
        </p>
      </div>
      <p className="no-print mt-1 text-muted">Open a question and answer it. The interviewer pushes back twice, then scores you. Tick it when you&apos;re ready.</p>

      <ol className="mt-4 divide-y divide-rule overflow-hidden rounded-lg border border-rule bg-sheet print:mt-1 print:list-decimal print:divide-y-0 print:space-y-0.5 print:rounded-none print:border-0 print:pl-5 print:text-[9.5pt] print:leading-[1.3]">
        {questions.map((question, i) => (
          <li key={i} id={`q${i + 1}`} className="relative scroll-mt-6 sm:flex print:list-item">
            <details className="group no-print min-w-0 flex-1">
              <summary className="flex cursor-pointer list-none items-baseline gap-2 py-4 pr-16 pl-4 -outline-offset-4 sm:gap-4 sm:px-5 sm:py-5 [&::-webkit-details-marker]:hidden">
                <span className="w-7 shrink-0 font-mono text-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 text-lg font-semibold leading-snug">{question}</span>
                <span aria-hidden className="shrink-0 font-mono text-xl leading-none text-muted group-open:hidden">+</span>
                <span aria-hidden className="hidden shrink-0 font-mono text-xl leading-none text-muted group-open:inline">−</span>
              </summary>
              <div className="px-4 pb-4 sm:pr-5 sm:pb-6 sm:pl-16">
                <PracticeQuestion dossierId={briefId} index={i} question={question} isSample={isSample} />
              </div>
            </details>

            {/* On a phone the tick sits in the top right corner, with room around it so a thumb can't miss. */}
            <label className="no-print absolute top-0 right-0 flex cursor-pointer gap-2.5 px-4 py-3.5 sm:static sm:shrink-0 sm:border-l sm:border-rule sm:p-5">
              <input
                type="checkbox"
                aria-label={`Ready: ${question}`}
                checked={ready.includes(i)}
                onChange={(e) => {
                  setReady(i, e.target.checked);
                  setJustTicked(e.target.checked ? i : null);
                }}
                className={`tick ${justTicked === i ? "tick-now" : ""}`}
              />
              <span className="hidden font-mono text-sm sm:mt-1 sm:inline">Ready</span>
            </label>

            {/* The PDF only needs the words. */}
            <span className="hidden print:inline">{question}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
