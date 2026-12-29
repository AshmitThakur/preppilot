"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { hasFewDetails, isJobPost } from "@/lib/describe";
import { DATE_LIMITS } from "@/lib/interview";
import type { JobPost } from "@/lib/job-posts";
import { FindJobPost } from "./FindJobPost";
import { Icon } from "./icons";
import { fitName, Pass } from "./Pass";
import { ResumeBox } from "./ResumeBox";
import { OnSign, Sign } from "./Sign";

/** What is written on the pass before the brief is made. */
export type Job = {
  company: string;
  heard: string; // the company the way it was heard, to check
  maybe: string; // the company they probably mean
  role: string;
  details: string; // a line for each thing they said, or the whole job post
  isPost: boolean; // the details came from a real job post, so they stay word for word
  picked: JobPost | null; // the post we found and they chose
  told: string; // their own details, for when they change their mind about that post
  at: string; // when the interview is, as the date box writes it
};

type Props = {
  job: Job;
  setJob: (job: Job) => void;
  resume: File | null;
  setResume: (file: File | null) => void;
  error: string;
  onBack: () => void;
  onMake: () => void;
};

/** A full job post, and not a few lines somebody typed. */
export const hasPost = (job: Job) => job.isPost && isJobPost(job.details, false);

const LABEL = "font-mono text-sm text-muted";

/** The boarding pass, filled in from what they said. Everything on it can be changed. */
export function PassForm({ job, setJob, resume, setResume, error, onBack, onMake }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const errorText = useRef<HTMLParagraphElement>(null);
  const change = (part: Partial<Job>) => setJob({ ...job, ...part });
  const { company, heard, maybe, role, details, picked, at } = job;
  const post = hasPost(job);
  const lines = details.split("\n").filter((line) => line.trim());

  // Start at the first thing that is missing, or else at the top.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    const empty = [...(form.current?.querySelectorAll<HTMLInputElement>("input[required]") ?? [])].find((input) => !input.value);
    (empty ?? title.current)?.focus({ preventScroll: !empty });
  }, []);
  useEffect(() => {
    if (error) errorText.current?.focus();
  }, [error]);

  return (
    <>
      <Sign tuck className="pt-4 sm:pt-6">
        <button type="button" onClick={onBack} className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold underline-offset-4 hover:underline">
          <Icon name="back" /> Back
        </button>
        <h1 ref={title} tabIndex={-1} className="headline mt-2 text-5xl outline-none sm:text-7xl">Is this right?</h1>
        <p className="mt-2 text-lg">Change anything that&apos;s wrong, then make your brief.</p>
      </Sign>
      <OnSign>
        <form
          ref={form}
          onSubmit={(e) => {
            e.preventDefault();
            onMake();
          }}
        >
          <Pass
            stub={
              <>
                <p className={`${LABEL} mb-2`}>Resume (optional)</p>
                <ResumeBox file={resume} onChange={setResume} />
                <button className="btn-main mt-6 flex w-full items-center justify-between gap-3 text-left text-lg md:mt-auto">
                  Make my brief <Icon name="arrow" />
                </button>
              </>
            }
          >
            <label htmlFor="company" className={LABEL}>To</label>
            <input
              id="company"
              required
              maxLength={120}
              autoComplete="off"
              value={company}
              onChange={(e) => change({ company: e.target.value })}
              placeholder="Company name"
              aria-describedby="company-check"
              className="pass-input pass-name headline"
              style={fitName(company || "Company name")}
            />
            <div id="company-check" className="mt-2 flex flex-wrap items-center gap-3">
              {heard ? (
                <p>
                  We heard <q>{heard}</q>.{" "}
                  {!maybe ? "Is the name right?" : company === maybe ? `Changed to ${maybe}.` : `Did you mean ${maybe}?`}
                </p>
              ) : company ? null : (
                <p className="font-semibold">Which company is it?</p>
              )}
              {maybe && company !== maybe ? (
                <button type="button" onClick={() => change({ company: maybe })} className="btn-plain text-sm">Use {maybe}</button>
              ) : null}
            </div>

            <div className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-[1.3fr_1fr]">
              <div className="min-w-0">
                <label htmlFor="role" className={LABEL}>Role</label>
                <input
                  id="role"
                  required={!post}
                  maxLength={120}
                  autoComplete="off"
                  value={role}
                  onChange={(e) => change({ role: e.target.value })}
                  placeholder="e.g. Data analyst"
                  aria-describedby="role-check"
                  className="pass-input text-xl font-semibold"
                />
                <p id="role-check" className="mt-2 font-semibold">{role || post ? "" : "What is the job called?"}</p>
              </div>
              <div className="min-w-0">
                <label htmlFor="at" className={LABEL}>Interview (optional, IST)</label>
                <input
                  id="at"
                  type="datetime-local"
                  {...DATE_LIMITS}
                  value={at}
                  onChange={(e) => change({ at: e.target.value })}
                  className={`pass-input text-lg ${at ? "font-semibold" : "text-muted"}`}
                />
              </div>
              <div className="min-w-0 lg:col-span-2">
                <label htmlFor="details" className={LABEL}>{post ? "The job post" : "They want"}</label>
                <textarea
                  id="details"
                  maxLength={20_000}
                  rows={2}
                  value={details}
                  onChange={(e) => change({ details: e.target.value })}
                  onPaste={() => change({ isPost: true })}
                  placeholder="Anything you know, one thing on each line, or paste the job post"
                  className={post ? "field mt-1 h-56 resize-y" : "pass-input max-h-64 resize-none text-lg font-semibold"}
                />
                {picked ? (
                  <p className="mt-2">
                    This is the text of <a href={picked.url} target="_blank" rel="noreferrer" className="text-link">{picked.title}</a>.
                    Remove anything that isn&apos;t about the job.{" "}
                    <button type="button" onClick={() => change({ picked: null, isPost: false, details: job.told })} className="btn-plain text-sm">
                      Don&apos;t use it
                    </button>
                  </p>
                ) : null}
              </div>
            </div>
          </Pass>
          {error ? <p ref={errorText} tabIndex={-1} role="alert" className="problem mt-5">{error}</p> : null}
        </form>

        {!post && !picked && hasFewDetails(lines) ? (
          <FindJobPost
            key={`${company}|${role}`}
            company={company}
            role={role}
            onPick={(found) => change({ picked: found, isPost: true, told: details, details: found.text })}
          />
        ) : null}
        <p className="mt-8 mb-12 max-w-[75ch] text-sm text-muted">
          The job and your resume go to an AI service (Google or Groq) to write the brief. Google may use them to improve its
          products, and people there may read them. We save the brief and the job description, but not the resume.
        </p>
      </OnSign>
    </>
  );
}
