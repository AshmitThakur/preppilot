import Link from "next/link";
import { sampleResult } from "@/lib/sample";
import { BoardingPass } from "./BoardingPass";
import { Header } from "./Header";

const INSIDE = [
  ["Likely questions", "8 to 10 questions they could ask you. Practice your answers and tick them off."],
  ["Resume match", "What the job asks for, your best proof for it, and the gap to prepare for."],
  ["The role", "What the job involves day to day, in plain words."],
  ["The company", "What it does, who pays it, and recent news with links so you can check."],
  ["One-page PDF", "Download the brief and read it on the way."],
];

/** What signed-out visitors see at "/". The boarding pass is the real one, filled with the sample brief. */
export function Landing() {
  return (
    <>
      <Header signedOut />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-[5fr_6fr] lg:gap-16">
          <div>
            <h1 className="headline text-5xl sm:text-6xl">Read this before you walk in.</h1>
            <p className="mt-5 max-w-[42ch] text-xl leading-relaxed">
              Paste a job description. PrepPilot looks up the company and writes you a one-page brief for the interview.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/login" className="btn-main text-lg">Make a brief</Link>
              <Link href="/sample" className="text-link py-2 text-lg">See a sample brief</Link>
            </div>
            <p className="mt-3 text-muted">You sign in with an email link. No password.</p>
          </div>

          <div>
            <BoardingPass result={sampleResult} heading="p" />
            <p className="mt-3 font-mono text-sm text-muted">Sample for {sampleResult.company}, a made-up company</p>
          </div>
        </div>

        <h2 className="headline mt-16 text-2xl sm:mt-28 sm:text-3xl">What&apos;s in a brief</h2>
        <dl className="mt-5 divide-y divide-rule rounded-lg border border-rule bg-sheet">
          {INSIDE.map(([name, text], i) => (
            <div key={name} className="flex gap-4 px-4 py-4 sm:gap-6 sm:px-6">
              <span aria-hidden className="w-6 shrink-0 font-mono leading-7 text-muted">{String(i + 1).padStart(2, "0")}</span>
              <div className="sm:flex sm:gap-6">
                <dt className="shrink-0 text-lg font-semibold sm:w-44">{name}</dt>
                <dd className="text-muted sm:leading-7">{text}</dd>
              </div>
            </div>
          ))}
        </dl>
      </main>
    </>
  );
}
