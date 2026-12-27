"use client";

import { useState } from "react";
import { post } from "@/lib/post";
import type { Feedback } from "@/lib/schema";

type Props = { dossierId: string | null; index: number; question: string };

/** Inside an opened question: write an answer, get feedback on it. */
export function PracticeQuestion({ dossierId, index, question }: Props) {
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFeedback(null);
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

  // The server reads the question from the saved brief, so practice only works on a saved one.
  if (!dossierId) {
    return <p className="text-muted">Practice works on briefs saved to your account. This one isn&apos;t saved.</p>;
  }

  return (
    <>
      <form onSubmit={submit} className="space-y-3">
        <label htmlFor={`answer-${index}`} className="block font-semibold">Practice your answer</label>
        <textarea
          id={`answer-${index}`}
          aria-label={`Practice your answer to: ${question}`}
          required
          minLength={20}
          maxLength={4000}
          rows={5}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Write it the way you would say it"
          className="field resize-y"
        />
        <div className="flex items-center justify-between gap-4">
          <button
            disabled={loading}
            className="btn-plain shrink-0 text-sm"
          >
            {loading ? "Checking..." : "Check my answer"}
          </button>
          <span className="text-sm text-muted">Answers aren&apos;t saved.</span>
        </div>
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
