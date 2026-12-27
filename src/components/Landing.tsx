import Link from "next/link";
import { sampleResult } from "@/lib/sample";
import { BeforeYouWalkIn } from "./BeforeYouWalkIn";
import { Header } from "./Header";

const ALSO = [
  ["Practice", "Type your answer to any question and see what worked and what's missing."],
  ["The role", "What the job involves day to day, in plain words."],
  ["The company", "What it does, who pays it, and recent news with links so you can check."],
  ["One-page PDF", "Download the brief and read it on the way."],
];

/** What signed-out visitors see at "/". The box on the right is the real one, filled with the sample brief. */
export function Landing() {
  return (
    <>
      <Header signedOut />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:py-16">
        <div className="grid items-start gap-12 lg:grid-cols-[5fr_6fr] lg:gap-16">
          <div>
            <h1 className="headline text-5xl sm:text-6xl">Read this before you walk in.</h1>
            <p className="mt-5 max-w-[42ch] text-xl leading-relaxed">
              Paste a job description. PrepPilot looks up the company and writes you a one-page brief: the questions to
              expect, the gap to prepare for, and what the job really is.
            </p>
            <Link href="/login" className="btn-main mt-8 text-lg">Make a brief</Link>
            <p className="mt-3 text-muted">You sign in with an email link. No password.</p>
          </div>

          <div>
            <p className="mb-3 text-muted">
              From a sample brief for {sampleResult.company}, a made-up company.{" "}
              <Link href="/sample" className="text-link text-ink">Read all of it</Link>
            </p>
            <BeforeYouWalkIn dossier={sampleResult.dossier} base="/sample" />
          </div>
        </div>

        <h2 className="headline mt-16 text-2xl sm:mt-24">Also in every brief</h2>
        <dl className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {ALSO.map(([name, text]) => (
            <div key={name} className="border-t-2 border-ink pt-3">
              <dt className="text-lg font-semibold">{name}</dt>
              <dd className="mt-1 text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </main>
    </>
  );
}
