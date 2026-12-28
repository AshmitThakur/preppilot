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
        // On a phone the score is beside the words, so the button under the pass shows without scrolling.
        <div className="flex items-center justify-between gap-4 md:flex-1 md:flex-col md:items-start md:gap-1">
          <div className="md:contents">
            <p className="font-mono text-sm text-muted">{match ? "Resume match" : "Questions"}</p>
            {match && dossier.short ? <p className="font-mono text-sm font-bold md:order-1">Rough guide</p> : null}
            {match?.requirements ? (
              <p className="text-muted md:order-2 md:mt-auto md:pt-1">
                Meets {met} of {match.requirements.length} main requirements
              </p>
            ) : null}
          </div>
          <p className="shrink-0">
            <span className="headline text-5xl text-ink md:text-8xl">{match ? match.score : questions.length}</span>
            {match ? <span className="font-mono text-lg">/10</span> : null}
          </p>
        </div>
      }
    >
      <p className="font-mono text-sm text-muted">To</p>
      <Company className="pass-name headline" style={fitName(company)}>{company}</Company>
      <dl className="mt-3 grid grid-cols-[1.6fr_1fr] gap-x-5 sm:gap-x-10 md:mt-6">
        <PassField name="Role">{jobTitle ?? firstSentence(dossier.role)}</PassField>
        <PassField name="Made on">{formatDate(date, "short")}</PassField>
      </dl>
    </Pass>
  );
}

function firstSentence(text: string) {
  return /^[\s\S]*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
}
