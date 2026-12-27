"use client";

import { useState } from "react";
import { post } from "@/lib/post";
import type { Feedback } from "@/lib/schema";

/** A small "Practice" link under a question: write an answer, get feedback on it. */
export function PracticeQuestion({ dossierId, index, question }: { dossierId: string; index: number; question: string }) {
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

  return (
    <details className="no-print">
      <summary className="w-fit cursor-pointer py-1.5 pr-3 text-sm text-accent">Practice</summary>
      <form onSubmit={submit} className="mb-4 mt-2 space-y-2">
        <textarea
          aria-label={`Your answer to: ${question}`}
          required
          minLength={20}
          maxLength={4000}
          rows={5}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Write it the way you would say it"
          className="w-full resize-y rounded-md border border-rule bg-sheet px-3 py-2.5 outline-none focus:border-accent"
        />
        <div className="flex items-center justify-between gap-4">
          <button
            disabled={loading}
            className="rounded-md border border-accent px-3 py-1.5 text-sm font-medium text-accent disabled:opacity-60"
          >
            {loading ? "Checking..." : "Check my answer"}
          </button>
          <span className="text-sm text-muted">Answers aren&apos;t saved.</span>
        </div>
        {error ? <p role="alert" className="text-sm text-warn">{error}</p> : null}
      </form>

      {feedback ? (
        <div role="status" className="mb-4 space-y-2 border-l-2 border-rule pl-4">
          <Points title="What worked" items={feedback.good} />
          <Points title="What's missing" items={feedback.missing} />
          <p>
            <span className="font-medium">Try this: </span>
            {feedback.tip}
          </p>
        </div>
      ) : null}
    </details>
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
