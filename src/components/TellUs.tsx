"use client";

import { useState } from "react";
import { DESCRIBE_SECONDS, isNothing, type Description } from "@/lib/describe";
import { post } from "@/lib/post";
import { AnswerBox } from "./AnswerBox";

/** Say or type what the job is, and it goes into the form below. It never starts a brief by itself. */
export function TellUs({ onFill }: { onFill: (description: Description) => void }) {
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const description = await post<Description>("/api/describe", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (isNothing(description)) setError("We couldn't find a company, a role or anything about a job in that. Try again, or fill in the form yourself.");
      else onFill(description);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-rule bg-sheet p-5">
      <label htmlFor="tell-us" className="block text-lg font-semibold">Tell us about it</label>
      <p>No job post at hand? Say the company, the role and what they&apos;re looking for. English, Hindi and Hinglish all work.</p>
      <AnswerBox
        id="tell-us"
        label="Tell us about the job"
        value={text}
        onChange={setText}
        onBusy={setRecording}
        disabled={loading}
        about="job"
        maxSeconds={DESCRIBE_SECONDS}
        minLength={10}
        rows={3}
        placeholder="e.g. Blinkit mein data analyst ka interview hai, SQL aur Excel chahiye"
      />
      <button disabled={loading || recording} className="btn-plain text-sm">
        {loading ? "Filling it in..." : "Fill in the form"}
      </button>
      <p className="text-sm text-muted">
        We don&apos;t save your recording. It goes to Google to be turned into text, and the text goes to Google or Groq. Google may
        use them to improve its products, and people there may review them.
      </p>
      {error ? <p role="alert" className="problem">{error}</p> : null}
    </form>
  );
}
