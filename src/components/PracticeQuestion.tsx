"use client";

import { useState } from "react";
import Link from "next/link";
import { post } from "@/lib/post";
import type { FollowUp } from "@/lib/pushback";
import type { Feedback } from "@/lib/schema";
import { AnswerBox } from "./AnswerBox";
import { askPushback, Pushback, unlockVoice } from "./Pushback";
import { PushbackExample } from "./PushbackParts";

type Props = { dossierId: string | null; index: number; question: string; isSample?: boolean };

/** Inside an opened question: write or say an answer, then get feedback on it or have it questioned. */
export function PracticeQuestion({ dossierId, index, question, isSample }: Props) {
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState<"feedback" | "pushback" | null>(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [recording, setRecording] = useState(false);
  const [first, setFirst] = useState<FollowUp | null>(null);

  /** Both buttons send the form. Which one was pressed decides what happens to the answer. */
  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dossierId) return;
    const wants = (e.nativeEvent.submitter as HTMLButtonElement | null)?.value === "feedback" ? "feedback" : "pushback";
    setError("");
    setFeedback(null);
    setLoading(wants);
    if (wants === "pushback") unlockVoice();
    try {
      if (wants === "pushback") {
        setFirst((await askPushback(dossierId, index, answer, [])).followUp ?? null);
      } else {
        const { feedback } = await post<{ feedback: Feedback }>("/api/practice", {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dossierId, questionIndex: index, answer }),
        });
        setFeedback(feedback);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(null);
    }
  }

  if (isSample) {
    return (
      <div className="space-y-5">
        <p>
          <Link href="/login" className="text-link">Sign in</Link> to practise your own answers. This is how one goes:
        </p>
        <PushbackExample className="space-y-8" under={question} />
      </div>
    );
  }

  // The server reads the question from the saved brief, so practice only works on a saved one.
  if (!dossierId) {
    return <p className="text-muted">Practice works on briefs saved to your account. This one isn&apos;t saved.</p>;
  }

  if (first) {
    return <Pushback dossierId={dossierId} index={index} answer={answer.trim()} first={first} onClose={() => setFirst(null)} />;
  }

  return (
    <>
      <form onSubmit={submit} className="space-y-3">
        <label htmlFor={`answer-${index}`} className="block font-semibold">Practise your answer</label>
        <AnswerBox
          id={`answer-${index}`}
          label={`Practise your answer to: ${question}`}
          value={answer}
          onChange={setAnswer}
          onBusy={setRecording}
          disabled={!!loading}
        />
        <div className="flex flex-wrap gap-3">
          <button value="pushback" disabled={!!loading || recording} className="btn-main px-4 py-1.5 text-sm">
            {loading === "pushback" ? "Thinking..." : "Push back on my answer"}
          </button>
          <button value="feedback" disabled={!!loading || recording} className="btn-plain text-sm">
            {loading === "feedback" ? "Checking..." : "Check my answer"}
          </button>
        </div>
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
