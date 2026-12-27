"use client";

import { useEffect, useState } from "react";
import type { DossierResult } from "@/lib/types";
import { DossierView } from "./DossierView";

const STEPS = ["Researching the company", "Writing your brief", "Checking every section"];

export function DossierForm() {
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DossierResult | null>(null);

  // The server doesn't stream progress yet, so move through the steps on a timer while waiting.
  useEffect(() => {
    if (!loading) return;
    const timers = [setTimeout(() => setStep(1), 6000), setTimeout(() => setStep(2), 20000)];
    return () => timers.forEach(clearTimeout);
  }, [loading]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (jobDescription.trim().length < 80) {
      setError("Paste at least a few lines of the job description.");
      return;
    }
    setStep(0);
    setLoading(true);
    setResult(null);

    const body = new FormData();
    body.set("company", company);
    body.set("jobDescription", jobDescription);
    if (resume) body.set("resume", resume);

    try {
      const res = await fetch("/api/dossier", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setResult(data as DossierResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      <form onSubmit={submit} className="no-print space-y-4 lg:sticky lg:top-6 lg:self-start">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">New brief</h1>
          <p className="mt-2 text-sm text-muted">
            Paste a job description. Get a one-page brief on the company, the role, and what they&apos;ll ask you.
          </p>
        </div>

        <div>
          <label htmlFor="company" className="block text-sm font-medium">Company</label>
          <input
            id="company"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="e.g. Zomato"
            className="mt-1 w-full rounded-md border border-rule bg-sheet px-3 py-2.5 outline-none focus:border-accent"
          />
        </div>

        <div>
          <label htmlFor="jd" className="block text-sm font-medium">Job description</label>
          <textarea
            id="jd"
            required
            rows={10}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here"
            className="mt-1 w-full resize-y rounded-md border border-rule bg-sheet px-3 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>

        <div>
          <label htmlFor="resume" className="block text-sm font-medium">
            Resume <span className="font-normal text-muted">(optional, PDF)</span>
          </label>
          <input
            id="resume"
            type="file"
            accept="application/pdf"
            onChange={(e) => setResume(e.target.files?.[0] ?? null)}
            className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border file:border-rule file:bg-sheet file:px-3 file:py-1.5 file:text-sm"
          />
        </div>

        <button
          disabled={loading}
          className="w-full rounded-md bg-accent px-4 py-2.5 font-medium text-white disabled:opacity-60"
        >
          {loading ? "Working..." : "Make my brief"}
        </button>

        {error ? <p className="text-sm text-warn">{error}</p> : null}
      </form>

      <div>
        {loading ? (
          <div className="mx-auto max-w-3xl rounded-lg border border-rule bg-sheet p-8">
            <ol className="space-y-3">
              {STEPS.map((label, i) => (
                <li key={label} className={i <= step ? "text-ink" : "text-muted/50"}>
                  <span className="mr-2 font-serif text-accent">{i < step ? "✓" : `${i + 1}.`}</span>
                  {label}
                  {i === step ? "..." : null}
                </li>
              ))}
            </ol>
            <p className="mt-5 text-sm text-muted">This usually takes under a minute.</p>
          </div>
        ) : result ? (
          <DossierView result={result} />
        ) : (
          <div className="mx-auto flex min-h-80 max-w-3xl items-center justify-center rounded-lg border border-dashed border-rule p-8 text-center text-muted">
            Your brief will appear here.
          </div>
        )}
      </div>
    </div>
  );
}
