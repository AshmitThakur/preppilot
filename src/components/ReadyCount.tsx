"use client";

import { useReady } from "@/lib/ready";

/** A block for each question, filled in when it's ready, and "3 of 8 ready". */
export function ReadyCount({ briefId, questions, savedReady }: { briefId: string; questions: string[]; savedReady?: number[] }) {
  const { ready } = useReady(briefId, questions, savedReady);
  return (
    <>
      <span aria-hidden className="mb-1.5 flex gap-1">
        {questions.map((question, i) => (
          <span key={question} className={`h-4 w-2 ${i < ready.length ? "bg-mark" : "bg-rule"}`} />
        ))}
      </span>
      <span className="whitespace-nowrap">
        {ready.length} of {questions.length} ready
      </span>
    </>
  );
}
