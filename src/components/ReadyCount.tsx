"use client";

import { useReady } from "@/lib/ready";

/** "3 of 8 ready", for the list of briefs. */
export function ReadyCount({ briefId, questions, savedReady }: { briefId: string; questions: string[]; savedReady?: number[] }) {
  const { ready } = useReady(briefId, questions, savedReady);
  return (
    <>
      {ready.length} of {questions.length} ready
    </>
  );
}
