"use client";

import { useState } from "react";
import Link from "next/link";
import { post } from "@/lib/post";
import type { Feedback } from "@/lib/schema";
import { AnswerBox } from "./AnswerBox";
import { usePractice } from "./Practice";

type Props = { dossierId: string | null; index: number; question: string; isSample?: boolean };

/** Inside an opened question: write or say an answer, then have it challenged in the interview room, or checked right here. */
export function PracticeQuestion({ dossierId, index, question, isSample }: Props) {
  const { answers, setAnswer, open, pushBack } = usePractice();
  const answer = answers[index] ?? "";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  /** Both buttons send the form. Which one was pressed decides what happens to the answer. */
  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dossierId) return;
    setError("");
    setFeedback(null);
    if ((e.nativeEvent.submitter as HTMLButtonElement | null)?.value !== "feedback") return pushBack(index);

    setLoading(true);
    try {
      const { feedback } = await post<{ feedback: Feedback }>("/api/practice", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dossierId, questionIndex: index, answer }),
      });
      setFeedback(feedback);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  if (isSample) {
    return (
      <div className="space-y-3">
        <p>
          <Link href="/login" className="text-link">Sign in</Link> to practise your own answers.
        </p>
        <button type="button" onClick={() => open()} className="btn-plain text-sm">See how it goes, with a made-up answer</button>
      </div>
    );
  }

  // The server reads the question from the saved brief, so practice only works on a saved one.
  if (!dossierId) {
    return <p className="text-muted">Practice works on briefs saved to your account. This one isn&apos;t saved.</p>;
  }

  return (
    <>
      <form onSubmit={submit} className="space-y-3">
        <label htmlFor={`answer-${index}`} className="block font-semibold">Practise your answer</label>
        <AnswerBox
          id={`answer-${index}`}
          label={`Practise your answer to: ${question}`}
          value={answer}
          onChange={(text) => setAnswer(index, text)}
          disabled={loading}
        >
          <button value="pushback" disabled={loading} className="btn-main order-first px-4 py-1.5 text-sm">Push back on my answer</button>
          <button value="feedback" disabled={loading} className="btn-plain text-sm">{loading ? "Checking..." : "Check my answer"}</button>
        </AnswerBox>
        <p className="text-sm text-muted">
          We don&apos;t save your recording or your answer. Recordings go to Google to be turned into text, and answers go
          to Google or Groq. Google may use them to improve its products and people there may review them, so leave out
          anything private.
        </p>
        {error ? <p role="alert" className="problem">{error}</p> : null}
      </form>

      {feedback ? (
        <div role="status" className="mt-4 space-y-2">
          <Points title="What worked" items={feedback.good} />
          <Points title="What's missing" items={feedback.missing} />
          <p>
            <span className="font-medium">Try this: </span>
            {feedback.tip}
          </p>
        </div>
      ) : null}
    </>
  );
}

function Points({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="font-medium">{title}</p>
      <ul className="list-disc space-y-1 pl-5">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
