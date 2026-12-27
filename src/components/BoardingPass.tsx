import { formatDate } from "@/lib/date";
import type { DossierResult } from "@/lib/types";

const STRIP = "bg-mark px-4 py-2 font-mono text-sm text-on-mark";

/**
 * The top of a brief: who, what, when and the score. Only shown on screen; the PDF has a plain heading.
 * `company` is the page's main heading in a brief, but not on the landing page, which has its own.
 */
export function BoardingPass({ result, heading: Company = "h1" }: { result: DossierResult; heading?: "h1" | "p" }) {
  const { company, dossier, jobTitle, createdAt } = result;
  const { match, questions } = dossier;
  const met = match?.requirements?.filter((r) => r.status === "met").length;
  const date = createdAt ? new Date(createdAt) : new Date();

  return (
    <header className="no-print wrap-anywhere pass flex">
      <div className="pass-main flex min-w-0 flex-1 flex-col bg-sheet">
        <p className={`${STRIP} sm:px-7`}>Interview brief</p>
        <div className="flex flex-1 flex-col gap-3 p-4 sm:gap-6 sm:px-7 sm:pt-5 sm:pb-6">
          <Company className="headline text-[clamp(1.625rem,9vw,2.25rem)] text-ink sm:text-6xl">{company}</Company>
          {/* On a phone the small names are hidden, because a job title and a date explain themselves. */}
          <dl className="mt-auto flex flex-wrap gap-x-10 gap-y-0.5 sm:gap-y-4">
            <Field name="Role">
              <span className="font-semibold">{jobTitle ?? firstSentence(dossier.role)}</span>
            </Field>
            <Field name="Made on">
              <span className="text-muted sm:font-semibold sm:text-ink">{formatDate(date, "short")}</span>
            </Field>
          </dl>
        </div>
      </div>

      <div className="pass-stub flex w-[6.5rem] shrink-0 flex-col bg-sheet sm:w-52">
        <p className={`${STRIP} sm:px-5`}>
          {match ? (
            <>
              <span className="sr-only sm:not-sr-only">Resume </span>
              <span className="capitalize sm:normal-case">match</span>
            </>
          ) : (
            <span className="-mx-1 whitespace-nowrap tracking-tighter sm:mx-0 sm:tracking-normal">Questions</span>
          )}
        </p>
        <div className="flex flex-1 flex-col justify-between gap-2 p-4 sm:px-5 sm:pt-5 sm:pb-6">
          <p>
            <span className="headline text-5xl text-ink sm:text-7xl">{match ? match.score : questions.length}</span>
            {match ? <span className="font-mono text-sm sm:text-lg">/10</span> : null}
          </p>
          {match && dossier.short ? <p className="font-mono text-sm font-semibold">Rough guide</p> : null}
          {match?.requirements ? (
            <p className="font-mono text-sm text-muted">
              <span className="sm:hidden">
                {met} of {match.requirements.length} met
              </span>
              <span className="hidden sm:inline">
                Meets {met} of {match.requirements.length} main requirements
              </span>
            </p>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function Field({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 max-w-md">
      <dt className="sr-only font-mono text-sm text-muted sm:not-sr-only">{name}</dt>
      <dd className="leading-snug sm:mt-0.5 sm:text-lg">{children}</dd>
    </div>
  );
}

function firstSentence(text: string) {
  return /^[\s\S]*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
}
