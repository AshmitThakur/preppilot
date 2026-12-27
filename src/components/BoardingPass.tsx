import { formatDate } from "@/lib/date";
import type { DossierResult } from "@/lib/types";

/** The top of a brief: who, what, when and the score. Only shown on screen; the PDF has a plain heading. */
export function BoardingPass({ result, date }: { result: DossierResult; date: Date }) {
  const { company, dossier, jobTitle } = result;
  const { match, questions } = dossier;
  const met = match?.requirements?.filter((r) => r.status === "met").length;

  return (
    <header className="no-print wrap-anywhere pass flex flex-col sm:flex-row">
      <div className="pass-main flex min-w-0 flex-1 flex-col bg-sheet">
        <p className="bg-mark px-5 py-2.5 font-mono text-sm text-on-mark sm:px-7">Interview brief</p>
        <div className="flex flex-1 flex-col gap-6 px-5 pt-5 pb-6 sm:px-7">
          <h1 className="headline text-5xl text-ink sm:text-6xl">{company}</h1>
          <dl className="mt-auto flex flex-wrap gap-x-10 gap-y-4">
            <Field name="Role">{jobTitle ?? firstSentence(dossier.role)}</Field>
            <Field name="Made on">{formatDate(date, "short")}</Field>
          </dl>
        </div>
      </div>

      <div className="pass-stub flex shrink-0 flex-col bg-sheet sm:w-52">
        <p className="bg-mark px-5 py-2.5 font-mono text-sm text-on-mark">{match ? "Resume match" : "To prepare"}</p>
        <div className="flex flex-1 items-baseline gap-3 px-5 pt-4 pb-5 sm:flex-col sm:justify-between sm:pt-5 sm:pb-6">
          <p className="shrink-0 text-ink">
            <span className="headline text-6xl text-ink sm:text-7xl">{match ? match.score : questions.length}</span>
            <span className="font-mono text-lg">{match ? "/10" : " questions"}</span>
          </p>
          {match?.requirements ? (
            <p className="font-mono text-sm text-muted">
              Meets {met} of {match.requirements.length} main requirements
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
      <dt className="font-mono text-sm text-muted">{name}</dt>
      <dd className="mt-0.5 text-lg font-semibold leading-snug">{children}</dd>
    </div>
  );
}

function firstSentence(text: string) {
  return /^[\s\S]*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
}
