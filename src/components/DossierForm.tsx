"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_RESUME_BYTES } from "@/lib/limit";
import { post } from "@/lib/post";
import type { DossierResult } from "@/lib/types";
import { DossierView } from "./DossierView";

const SECTIONS = [
  "What the company does and who pays for it",
  "Recent news, with links",
  "The job in plain words",
  "Questions they're likely to ask",
  "How your resume matches, if you add one",
  "Questions you can ask them",
];

export function DossierForm() {
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DossierResult | null>(null);

  const output = useRef<HTMLDivElement>(null);

  // The server doesn't report progress, so just count the seconds while waiting.
  useEffect(() => {
    if (!loading) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [loading]);

  // On a phone the brief sits below the form, so bring it into view.
  useEffect(() => {
    if (loading || result) output.current?.scrollIntoView();
  }, [loading, result]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (jobDescription.trim().length < 80) {
      setError("Paste at least a few lines of the job description.");
      return;
    }
    if (resume && resume.size > MAX_RESUME_BYTES) {
      setError("Your resume is too big. Use a PDF under 4 MB.");
      return;
    }
    setSeconds(0);
    setLoading(true);
    setResult(null);

    const body = new FormData();
    body.set("company", company);
    body.set("jobDescription", jobDescription);
    if (resume) body.set("resume", resume);

    try {
      setResult(await post<DossierResult>("/api/dossier", { body }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      <form onSubmit={submit} className="no-print space-y-4 lg:sticky lg:top-6 lg:self-start">
        <h1 className="text-3xl font-semibold tracking-tight">New brief</h1>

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
            className="mt-1 w-full resize-y rounded-md border border-rule bg-sheet px-3 py-2.5 outline-none focus:border-accent"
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
          <p className="mt-2 text-sm text-muted">
            Your job description and resume go to an AI service (Google or Groq) to write the brief. Google may use them
            to improve its products. We save the brief and job description, but not the resume.
          </p>
        </div>

        <button
          disabled={loading}
          className="w-full rounded-md bg-accent px-4 py-2.5 font-medium text-white disabled:opacity-60"
        >
          {loading ? "Working..." : "Make my brief"}
        </button>

        {error ? <p role="alert" className="text-sm text-warn">{error}</p> : null}
      </form>

      <div ref={output} className="scroll-mt-4 lg:scroll-mt-24">
        {loading ? (
          <div role="status" className="mx-auto max-w-3xl rounded-lg border border-rule bg-sheet p-5 sm:p-8">
            <p className="text-lg font-semibold">Making your brief</p>
            <p className="mt-1 text-muted">
              Looking up {company}, then writing and checking each section. This usually takes under a minute.
            </p>
            <p aria-hidden className="mt-4 text-sm tabular-nums text-muted">Time so far: {seconds}s</p>
          </div>
        ) : result ? (
          <DossierView result={result} />
        ) : (
          <div className="mx-auto max-w-3xl rounded-lg border border-rule p-5 sm:p-8">
            <h2 className="text-lg font-semibold">What you&apos;ll get</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
              {SECTIONS.map((section) => (
                <li key={section}>{section}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
