import Link from "next/link";
import { formatDate } from "@/lib/date";
import type { Departure } from "@/lib/departures";
import { formatComingUp, formatDateTime, STATUS_NAME } from "@/lib/interview";
import { CompanyMark } from "./CompanyMark";
import { Countdown } from "./Countdown";
import { ReadyCount } from "./ReadyCount";

const letters = new Intl.Segmenter("en", { granularity: "grapheme" }); // keeps Hindi letters and their signs together

/** A company name in split flaps, like the places on a station board. Screen readers get the plain name. */
export function Flaps({ name, row = 0 }: { name: string; row?: number }) {
  let place = 0;
  return (
    <>
      <span className="sr-only">{name}</span>
      <span aria-hidden className="flaps text-xl max-[24rem]:text-lg max-[22rem]:text-base sm:text-2xl">
        {name.split(/\s+/).map((word, w) => (
          <span key={w}>
            {[...letters.segment(word)].map(({ segment }, i) => (
              <span key={i} style={{ "--delay": `${Math.min(row, 4) * 40 + Math.min(place++, 16) * 12}ms` } as React.CSSProperties}>
                {segment}
              </span>
            ))}
          </span>
        ))}
      </span>
    </>
  );
}

/** Rows of the departures board: when, where, how many questions are ready, and the match. Dark in both themes. */
export function Departures({ briefs, over }: { briefs: Departure[]; over?: boolean }) {
  return (
    <ul className="divide-y divide-rule">
      {briefs.map((d, row) => (
        <li key={d.id}>
          <Link
            href={`/dossier/${d.id}`}
            className="grid gap-x-8 gap-y-3 px-4 py-5 -outline-offset-4 hover:bg-sheet sm:px-6 md:grid-cols-[13rem_minmax(0,1fr)_8.5rem_4rem] md:items-center"
          >
            <span className="block font-mono text-sm text-muted">
              {!d.interview_at ? (
                `Made ${formatDate(new Date(d.created_at), "short")}`
              ) : over ? (
                formatDateTime(d.interview_at)
              ) : (
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 md:block">
                  <span className="block min-h-7 text-xl font-bold text-mark md:min-h-8">
                    <Countdown at={d.interview_at} past="now" />
                  </span>
                  <span className="whitespace-nowrap">{formatComingUp(d.interview_at)}</span>
                </span>
              )}
              {d.status && d.status !== "preparing" ? <span className="block text-ink">{STATUS_NAME[d.status]}</span> : null}
            </span>
            <span className="flex min-w-0 items-center gap-3 sm:gap-4">
              <CompanyMark company={d.company} site={d.site} />
              <span className="min-w-0"><Flaps name={d.company} row={row} /></span>
            </span>
            <span className="flex items-end justify-between gap-4 font-mono text-sm text-muted max-[23rem]:text-xs md:contents">
              <span className="block">
                <ReadyCount briefId={d.id} questions={d.questions} savedReady={d.ready} />
              </span>
              <span className="block md:text-right">
                {typeof d.score === "number" ? (
                  <>
                    <span className="text-2xl font-bold text-ink">{d.score}</span>/10
                    <span className="ml-1 md:ml-0 md:block">match</span>
                  </>
                ) : (
                  "No score"
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The dark board itself. When it is held up against the sign, it has the same thick edge as the boarding pass. */
export function DepartureBoard({ onSign, children }: { onSign?: boolean; children: React.ReactNode }) {
  return <div className={`night overflow-hidden rounded-xl bg-paper text-ink ${onSign ? "border-4 border-on-mark dark:border-mark" : "border border-rule"}`}>{children}</div>;
}
