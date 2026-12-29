"use client";

import { startTransition, useCallback, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DESCRIBE_LETTERS, isJobPost, isNothing, type Description } from "@/lib/describe";
import { fromDateBox } from "@/lib/interview";
import { findJobTitle } from "@/lib/job-title";
import { companySite } from "@/lib/logo";
import { post } from "@/lib/post";
import type { DossierResult } from "@/lib/types";
import { AskBox } from "./AskBox";
import { DossierView } from "./DossierView";
import { FillingPass } from "./FillingPass";
import { Icon } from "./icons";
import { hasPost, PassForm, type Job } from "./PassForm";
import { Sign } from "./Sign";
import { Waiting } from "./Waiting";

const EMPTY: Job = { company: "", heard: "", maybe: "", role: "", details: "", isPost: false, picked: null, told: "", at: "" };

const postJson = <T,>(url: string, data: unknown) =>
  post<T>(url, { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

const MAX_LETTERS = 20_000; // the most the server takes, and the most that fits in the boxes

/** What the server gets as the job description, and whether it is only what somebody told us. */
function jobText(job: Job) {
  const role = job.role.trim();
  if (hasPost(job)) {
    // A post stays word for word. The role goes above it only when it isn't the one in the post.
    const text = job.details.trim();
    return { text: role && role !== findJobTitle(text) ? `Role: ${role}\n${text}` : text, described: false };
  }
  const lines = job.details.split("\n").map((line) => line.replace(/^[-•*\s]+/, "").trim()).filter(Boolean);
  return { text: [`Role: ${role}`, ...lines.map((line) => `- ${line}`)].join("\n"), described: true };
}

/**
 * The home page for signed-in people. One thing at a time: the box, the pass being filled in, the pass to check, the
 * wait, and the brief.
 * startTransition lets the browser move the boarding pass from one to the next (see Pass.tsx).
 */
export function NewBrief({ below }: { below: React.ReactNode }) {
  const router = useRouter();
  const [stage, setStage] = useState<"ask" | "reading" | "check" | "waiting" | "brief">("ask");
  const [text, setText] = useState("");
  const [read, setRead] = useState(""); // the text the pass was filled in from
  const [spoken, setSpoken] = useState(false); // they said it aloud
  const [found, setFound] = useState<Job | null>(null); // what we found in it, while the pass fills in
  const [job, setJob] = useState(EMPTY);
  const [resume, setResume] = useState<File | null>(null);
  const [result, setResult] = useState<DossierResult | null>(null);
  const [error, setError] = useState("");
  const [cameBack, setCameBack] = useState(false);
  const asking = useRef(false); // so two quick taps on Next or Make my brief ask only once
  const screen = useRef<HTMLDivElement>(null);

  // When the screen changes, move there, so keyboard and screen reader users aren't left behind. A layout effect does
  // it before the browser takes the picture that the boarding pass moves to.
  useLayoutEffect(() => {
    if (stage === "ask" || stage === "check") return; // these two choose their own place
    screen.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [stage]);

  /** Shows the pass, filled in with as much as we know. */
  const showPass = useCallback((next: Job, from: string) => {
    startTransition(() => {
      setJob(next);
      setRead(from);
      setError("");
      setStage("check");
    });
  }, []);

  const passFilled = useCallback(() => {
    if (found) showPass(found, text);
  }, [found, text, showPass]);

  /** Finds the company and the role in what they said, typed or pasted. */
  async function next(words: string, aloud: boolean) {
    if (asking.current) return;
    if (words === read) return showPass(job, read); // they only went back to look
    asking.current = true;
    startTransition(() => {
      setError("");
      setSpoken(aloud);
      setFound(null);
      setStage("reading");
    });
    try {
      const answer = await postJson<Description>("/api/describe", { text: words.trim().slice(0, DESCRIBE_LETTERS) });
      const isPost = isJobPost(words, aloud);
      if (!isPost && isNothing(answer)) throw new Error("We couldn't find a company, a role or anything about a job in that.");
      const { company, heard, maybe, role, details } = answer;
      const jobTitle = role || (isPost ? (findJobTitle(words) ?? "") : "");
      // Only something said aloud can be misheard. In a post, the name is spelled the way they spell it.
      setFound({ ...EMPTY, company, heard: isPost ? "" : heard, maybe: isPost ? "" : maybe, role: jobTitle, details: isPost ? words.trim() : details.join("\n"), isPost, at: job.at });
    } catch (err) {
      startTransition(() => {
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setCameBack(true);
        setStage("ask");
      });
    } finally {
      asking.current = false;
    }
  }

  /** When we couldn't read it. Their words go on the pass as they are, so nothing they wrote is lost. */
  function fillInMyself() {
    const isPost = isJobPost(text, false);
    showPass({ ...EMPTY, role: isPost ? (findJobTitle(text) ?? "") : "", details: text.trim(), isPost, at: job.at }, "");
  }

  async function make() {
    if (asking.current) return;
    asking.current = true;
    try {
      await resume?.slice(0, 1).arrayBuffer();
    } catch {
      // The browser won't send a file that was changed or moved after it was chosen.
      setResume(null);
      setError("Your resume was changed or moved after you chose it. Choose it again.");
      asking.current = false;
      return;
    }
    startTransition(() => {
      setError("");
      setStage("waiting");
    });
    const { text: whole, described } = jobText(job);
    const jobDescription = whole.slice(0, MAX_LETTERS); // the role above it can make a very long post too long
    const body = new FormData();
    body.set("company", job.company.trim());
    body.set("jobDescription", jobDescription);
    if (described) body.set("described", "yes");
    if (resume) body.set("resume", resume);

    try {
      const made = await post<DossierResult>("/api/dossier", { body });
      const site = companySite({ company: made.company, post: jobDescription, sources: made.sources, facts: made.dossier.company, news: made.dossier.news });
      const brief = await saveDate({ ...made, site, jobTitle: job.role.trim() || findJobTitle(jobDescription) });
      startTransition(() => {
        setResult(brief);
        setStage("brief");
      });
    } catch (err) {
      startTransition(() => {
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setStage("check");
      });
    } finally {
      asking.current = false;
    }
  }

  /** The date goes with the saved brief. If that fails, the brief is still fine, so it only gets a note. */
  async function saveDate(made: DossierResult): Promise<DossierResult> {
    const interviewAt = job.at ? fromDateBox(job.at) : null;
    if (!interviewAt || !made.id) return made;
    try {
      await postJson("/api/plan", { dossierId: made.id, interviewAt });
      return { ...made, plan: { interviewAt, status: "preparing", ready: [], updates: [], checkedAt: null } };
    } catch {
      return { ...made, notes: [...made.notes, "We couldn't save your interview date. Try adding it again below."] };
    }
  }

  /** Back to an empty box. The resume stays, because most people use the same one again. */
  function startAgain() {
    startTransition(() => {
      setStage("ask");
      setText("");
      setSpoken(false);
      setRead("");
      setJob(EMPTY);
      setResult(null);
      setCameBack(true);
    });
    router.refresh(); // so the new brief is on the small board under the box
  }

  if (stage === "check") {
    return (
      <PassForm
        job={job}
        setJob={setJob}
        resume={resume}
        setResume={setResume}
        error={error}
        onMake={make}
        onBack={() =>
          startTransition(() => {
            setError("");
            setCameBack(true);
            setStage("ask");
          })
        }
      />
    );
  }

  if (stage === "reading") {
    return (
      <div ref={screen} tabIndex={-1} className="outline-none">
        <FillingPass said={text.trim()} spoken={spoken} found={found} onFilled={passFilled} />
      </div>
    );
  }

  if (stage === "waiting" || (stage === "brief" && result)) {
    return (
      <div ref={screen} tabIndex={-1} className="outline-none">
        {result ? (
          <DossierView
            result={result}
            top={
              <button type="button" onClick={startAgain} className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold underline-offset-4 hover:underline">
                <Icon name="back" /> Make another brief
              </button>
            }
          />
        ) : (
          <Waiting company={job.company} site={companySite({ company: job.company, post: job.details })} role={job.role} />
        )}
      </div>
    );
  }

  return (
    <>
      <Sign className="pt-8 pb-8 sm:pt-12 sm:pb-12">
        <h1 className="headline text-6xl sm:text-8xl">Where&apos;s your interview?</h1>
        <p id="job-help" className="mt-3 mb-6 text-lg sm:text-xl">
          Say it, type it, or paste the whole job post. English, Hindi and Hinglish all work.
        </p>
        <AskBox text={text} onChange={setText} onNext={next} wasSpoken={spoken} focus={cameBack} />
        {error ? (
          <div className="mt-4">
            <p role="alert" className="problem">{error}</p>
            <button type="button" onClick={fillInMyself} className="btn-plain mt-3">Fill in the pass myself</button>
          </div>
        ) : null}
      </Sign>
      <div className="mx-auto w-full max-w-6xl px-5 pt-4 pb-14">
        <p className="max-w-[95ch] text-sm text-muted">
          Your voice goes to Google, and your words to Google or Groq. We don&apos;t save recordings. Google may use both to
          improve its products, and people there may review them.
        </p>
        {below}
      </div>
    </>
  );
}
