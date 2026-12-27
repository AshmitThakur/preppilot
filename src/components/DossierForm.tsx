"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { hasFewDetails, type Description } from "@/lib/describe";
import { findJobTitle } from "@/lib/job-title";
import { post } from "@/lib/post";
import type { JobPost } from "@/lib/job-posts";
import type { DossierResult } from "@/lib/types";
import { DossierView } from "./DossierView";
import { FindJobPost } from "./FindJobPost";
import { ResumeBox } from "./ResumeBox";
import { TellUs } from "./TellUs";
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
  // Only used after "Tell us about it": what we understood, the role, and the job post they picked, if any.
  const [told, setTold] = useState<(Description & { filled: string }) | null>(null);
  const [role, setRole] = useState("");
  const [picked, setPicked] = useState<JobPost | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DossierResult | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const errorText = useRef<HTMLParagraphElement>(null);
  const form = useRef<HTMLFormElement>(null);

  // A real post, picked or pasted over what we filled in, has its own title and is no longer just a description.
  const described = !!told && !picked && (jobDescription.trim() === "" || told.filled.split("\n").some((line) => line && jobDescription.includes(line)) || jobDescription.trim().length < 80);

  // When the screen changes, move there, so keyboard and screen reader users aren't left behind.
  useEffect(() => {
    if (loading || result) {
      screen.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else if (error) {
      errorText.current?.focus();
    }
  }, [loading, result, error]);

  /** Puts what they told us in the form, and goes to the first thing that is missing, or else to the company to check. */
  function fill(description: Description) {
    const filled = description.details.map((detail) => `- ${detail}`).join("\n");
    const own = told ? "" : jobDescription.trim(); // something they typed or pasted themselves stays
    // flushSync shows the new form right away, because the role box must be on the page before we can go to it.
    flushSync(() => {
      setTold({ ...description, filled });
      setPicked(null);
      setCompany(description.company || company);
      setRole(description.role || role);
      setJobDescription([own, filled].filter(Boolean).join("\n"));
      setError("");
    });
    const missingRole = (description.company || company) && !(description.role || role);
    form.current?.querySelector<HTMLInputElement>(missingRole ? "#role" : "#company")?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!described && jobDescription.trim().length < 80) {
      setError("Paste at least a few lines of the job description.");
      return;
    }
    setLoading(true);

    const body = new FormData();
    body.set("company", company);
    const text = described ? `Role: ${role.trim()}\n${jobDescription}` : jobDescription;
    body.set("jobDescription", text);
    if (described) body.set("described", "yes");
    if (resume) body.set("resume", resume);

    try {
      const made = await post<DossierResult>("/api/dossier", { body });
      setResult({ ...made, jobTitle: findJobTitle(text) ?? (described ? role.trim() : null) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  /** Their own words come back when they change their mind about the post. */
  function choosePost(post: JobPost | null) {
    setPicked(post);
    setJobDescription(post?.text ?? told?.filled ?? "");
  }

  /** Back to an empty form. The resume stays, because most people use the same one again. */
  function startAgain() {
    setResult(null);
    setCompany("");
    setRole("");
    setJobDescription("");
    setTold(null);
    setPicked(null);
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
      <div className="space-y-8">
        <h1 className="headline text-4xl sm:text-5xl">New brief</h1>
        <TellUs onFill={fill} />
        <form ref={form} onSubmit={submit} className="space-y-6">
          <p role="status" className={told ? "font-semibold" : "text-muted"}>
            {told ? "We filled this in from what you said. Check it, then make your brief." : "Or fill it in yourself."}
          </p>

          <div>
            <label htmlFor="company" className="block font-semibold">Company</label>
            <input
              id="company"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Zomato"
              aria-describedby={told ? "company-check" : undefined}
              className="field mt-1.5"
            />
            {told ? (
              <div id="company-check" className="wrap-anywhere mt-2 flex flex-wrap items-center gap-3">
                {told.heard ? (
                  <p>
                    We heard <q>{told.heard}</q>.{" "}
                    {!told.maybe ? "Is the name right?" : company === told.maybe ? `Changed to ${told.maybe}.` : `Did you mean ${told.maybe}?`}
                  </p>
                ) : company ? null : (
                  <p className="font-semibold">You didn&apos;t say which company. Which one is it?</p>
                )}
                {told.maybe && company !== told.maybe ? (
                  <button type="button" onClick={() => setCompany(told.maybe)} className="btn-plain text-sm">Use {told.maybe}</button>
                ) : null}
              </div>
            ) : null}
          </div>

          {described ? (
            <div>
              <label htmlFor="role" className="block font-semibold">Role</label>
              <input
                id="role"
                required
                maxLength={120}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Data analyst"
                aria-describedby={told?.role ? undefined : "role-check"}
                className="field mt-1.5"
              />
              {told?.role ? null : <p id="role-check" className="mt-2 font-semibold">You didn&apos;t say the role. What is the job called?</p>}
            </div>
          ) : null}

          <div>
            <label htmlFor="jd" className="block font-semibold">{described ? "What you know about the job" : "Job description"}</label>
            <textarea
              id="jd"
              required={!described}
              rows={9}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder={described ? "Add anything else you know, or paste the job post" : "Paste the full job description here"}
              className="field mt-1.5 resize-y"
            />
            {picked ? (
              <p className="wrap-anywhere mt-2">
                This is the text of{" "}
                <a href={picked.url} target="_blank" rel="noreferrer" className="text-link">{picked.title}</a>. Remove anything that isn&apos;t about the job.{" "}
                <button type="button" onClick={() => choosePost(null)} className="btn-plain text-sm">Don&apos;t use it</button>
              </p>
            ) : described && told && hasFewDetails(told.details) ? (
              <FindJobPost key={`${company}|${role}`} company={company} role={role} onPick={choosePost} />
            ) : null}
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
      </div>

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
