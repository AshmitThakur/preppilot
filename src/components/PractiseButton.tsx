"use client";

import { useReady } from "@/lib/ready";
import { firstUnready } from "@/lib/questions";

type Props = { briefId: string | null; questions: string[]; savedReady?: number[] };

/** Opens the first question that isn't ticked yet, and goes there. */
export function PractiseButton({ briefId, questions, savedReady }: Props) {
  const { ready } = useReady(briefId, questions, savedReady);

  function open() {
    const row = document.getElementById(`q${firstUnready(ready, questions.length) + 1}`);
    const details = row?.querySelector("details");
    if (!row || !details) return;
    details.open = true;
    row.scrollIntoView();
    details.querySelector("summary")?.focus({ preventScroll: true });
  }

  return (
    <button type="button" onClick={open} className="btn-main text-lg">
      Practise with an interviewer who argues back
    </button>
  );
}
