"use client";

import { useEffect, useRef, useState } from "react";
import { findJobTitle } from "@/lib/job-title";
import { post } from "@/lib/post";
import type { DossierResult } from "@/lib/types";
import { DossierView } from "./DossierView";
import { ResumeBox } from "./ResumeBox";
import { Waiting } from "./Waiting";

const SECTIONS = [
  "Three questions to have ready, and the gap to prepare for",
  "More likely questions, and an interviewer who argues back",
  "The job in plain words",
  "How your resume matches, if you add one",
  "The company and its recent news, with links",
  "Questions you can ask them",
];

/** The home page for signed-in people. It shows one thing at a time: the form, the wait, or the brief. */
export function DossierForm() {
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DossierResult | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const errorText = useRef<HTMLParagraphElement>(null);

  // When the screen changes, move there, so keyboard and screen reader users aren't left behind.
  useEffect(() => {
    if (loading || result) {
      screen.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else if (error) {
      errorText.current?.focus();
    }
  }, [loading, result, error]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (jobDescription.trim().length < 80) {
      setError("Paste at least a few lines of the job description.");
      return;
    }
    setLoading(true);

    const body = new FormData();
    body.set("company", company);
    body.set("jobDescription", jobDescription);
    if (resume) body.set("resume", resume);

    try {
      const made = await post<DossierResult>("/api/dossier", { body });
      setResult({ ...made, jobTitle: findJobTitle(jobDescription) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  /** Back to an empty form. The resume stays, because most people use the same one again. */
  function startAgain() {
    setResult(null);
    setCompany("");
    setJobDescription("");
  }

  if (loading || result) {
    return (
      <div ref={screen} tabIndex={-1} className="outline-none">
        {result ? (
          <>
            <button onClick={startAgain} className="no-print btn-plain mb-8 text-sm">Make another brief</button>
            <DossierView result={result} />
          </>
        ) : (
          <Waiting company={company} />
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-20">
      <form onSubmit={submit} className="space-y-6">
        <h1 className="headline text-4xl sm:text-5xl">New brief</h1>

        <div>
          <label htmlFor="company" className="block font-semibold">Company</label>
          <input
            id="company"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="e.g. Zomato"
            className="field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="jd" className="block font-semibold">Job description</label>
          <textarea
            id="jd"
            required
            rows={9}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here"
            className="field mt-1.5 resize-y"
          />
        </div>

        <div>
          <p className="mb-1.5 font-semibold">
            Resume <span className="font-normal text-muted">(optional)</span>
          </p>
          <ResumeBox file={resume} onChange={setResume} />
          <p className="mt-3 text-sm text-muted">
            Your job description and resume go to an AI service (Google or Groq) to write the brief. Google may use them
            to improve its products, and people there may read them. We save the brief and job description, but not the resume.
          </p>
        </div>

        {error ? <p ref={errorText} tabIndex={-1} role="alert" className="problem">{error}</p> : null}
        <button className="btn-main w-full text-lg sm:w-auto">Make my brief</button>
      </form>

      <aside className="self-start overflow-hidden rounded-xl bg-sheet lg:mt-20">
        <h2 className="bg-mark px-5 py-2 font-mono text-sm text-on-mark">What you get</h2>
        <ol className="divide-y divide-rule px-5 py-1">
          {SECTIONS.map((section, i) => (
            <li key={section} className="flex gap-3 py-3">
              <span aria-hidden className="shrink-0 font-mono text-sm leading-6 text-muted">{String(i + 1).padStart(2, "0")}</span>
              {section}
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
