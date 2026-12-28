import Link from "next/link";
import { sampleResult } from "@/lib/sample";
import { BoardingPass } from "./BoardingPass";
import { Header } from "./Header";
import { Moment } from "./Moment";

const INSIDE = [
  ["Likely questions", "8 to 10 questions they could ask you, each with an interviewer who pushes back."],
  ["Resume match", "What the job asks for, your best proof for it, and the gap to prepare for."],
  ["The role", "What the job involves day to day, in plain words."],
  ["The company", "Who owns it, its rivals, its latest results and recent news, with links so you can check."],
  ["One-page PDF", "Download the brief and read it on the way."],
];

/** What signed-out visitors see at "/": a weak answer being challenged, then one button. The rest is further down. */
export function Landing() {
  return (
    <>
      <Header signedOut />
      <main className="flex-1">
        <section aria-label="An example" className="hero hero-full grid lg:grid-cols-2">
          <Moment play>
            <div className="your-turn after-moment">
              <h1 className="headline text-[1.75rem] sm:text-4xl">Find your weak answers before they do.</h1>
              <p className="mt-2 max-w-[46ch] text-lg">
                Give PrepPilot a job post. You get a one-page brief, and an interviewer who argues back.
              </p>
              <Link href="/login" className="btn-main mt-5 inline-flex items-center gap-3 text-lg">Make a brief</Link>
            </div>
          </Moment>
        </section>

        <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:py-24">
          <h2 className="headline text-3xl sm:text-5xl">What&apos;s in a brief</h2>
          <div className="mt-8">
            <BoardingPass result={sampleResult} heading="p" still />
          </div>
          <p className="mt-4 text-lg">
            This one is for {sampleResult.company}, a made-up company. <Link href="/sample" className="text-link inline-block py-1 font-semibold">Read the whole brief</Link>
          </p>
          <dl className="mt-10 divide-y divide-rule border-y border-rule">
            {INSIDE.map(([name, text]) => (
              <div key={name} className="py-5 sm:flex sm:gap-6">
                <dt className="shrink-0 text-xl font-bold sm:w-60">{name}</dt>
                <dd className="max-w-[62ch] text-lg">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </main>
      <footer className="border-t border-rule">
        <div className="mx-auto w-full max-w-6xl px-5 py-5">
          <Link href="/privacy" className="text-link inline-block py-2">Privacy</Link>
        </div>
      </footer>
    </>
  );
}
