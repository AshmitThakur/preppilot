import { formatDate } from "@/lib/date";
import type { DossierResult } from "@/lib/types";
import { fitName, Pass, PassField } from "./Pass";

/**
 * The top of a brief: who, what, when and the score. Only shown on screen; the PDF has a plain heading.
 * `company` is the page's main heading in a brief, but not on the landing page, which has its own.
 */
export function BoardingPass({ result, heading: Company = "h1", still }: { result: DossierResult; heading?: "h1" | "p"; still?: boolean }) {
  const { company, dossier, jobTitle, createdAt } = result;
  const { match, questions } = dossier;
  const met = match?.requirements?.filter((r) => r.status === "met").length;
  const date = createdAt ? new Date(createdAt) : new Date();

  return (
    <Pass
      still={still}
      stub={
        <>
          <div className="flex items-baseline justify-between gap-4 md:block">
            <p className="font-mono text-sm text-muted">{match ? "Resume match" : "Questions"}</p>
            <p className="md:mt-1">
              <span className="headline text-6xl text-ink md:text-8xl">{match ? match.score : questions.length}</span>
              {match ? <span className="font-mono text-lg">/10</span> : null}
            </p>
          </div>
          {match && dossier.short ? <p className="font-mono text-sm font-bold">Rough guide</p> : null}
          {match?.requirements ? (
            <p className="mt-auto pt-2 text-muted">
              Meets {met} of {match.requirements.length} main requirements
            </p>
          ) : null}
        </>
      }
    >
      <p className="font-mono text-sm text-muted">To</p>
      <Company className="pass-name headline" style={fitName(company)}>{company}</Company>
      <dl className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-[1.6fr_1fr]">
        <PassField name="Role">{jobTitle ?? firstSentence(dossier.role)}</PassField>
        <PassField name="Made on">{formatDate(date, "short")}</PassField>
      </dl>
    </Pass>
  );
}

function firstSentence(text: string) {
  return /^[\s\S]*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
}
