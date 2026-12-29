import { COMPANY_FACTS, companyLines } from "@/lib/company";
import { formatDate } from "@/lib/date";
import { SHORT_NOTE, SHORT_NOTE_NO_MATCH } from "@/lib/describe";
import type { Source } from "@/lib/research";
import type { DossierResult } from "@/lib/types";
import { BeforeYouWalkIn } from "./BeforeYouWalkIn";
import { BoardingPass } from "./BoardingPass";
import { Checklist } from "./Checklist";
import { InterviewPlan } from "./InterviewPlan";
import { NewsUpdates } from "./NewsUpdates";
import { PdfButton } from "./PdfButton";
import { Practice } from "./Practice";
import { PractiseButton } from "./PractiseButton";
import { ResumeMatch } from "./ResumeMatch";
import { ScrollIn } from "./ScrollIn";
import { OnSign, Sign } from "./Sign";
import { Timeline } from "./Timeline";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section
      id={id}
      className="scroll-mt-6 break-inside-avoid border-t border-rule pt-8 print:pt-2"
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`} className="headline text-2xl print:text-[11pt]">{title}</h2>
      <div className="mt-3 max-w-[70ch] space-y-2 leading-relaxed print:mt-1 print:max-w-none print:space-y-0.5 print:text-[9.5pt] print:leading-[1.3]">
        {children}
      </div>
    </section>
  );
}

/** A link to where something comes from, and the day it was published when we know it and it isn't already shown. */
function Cite({ source, dated }: { source?: Source; dated?: boolean }) {
  if (!source) return null;
  return (
    <>
      {" "}
      <a href={source.url} target="_blank" rel="noreferrer" className="text-link" aria-label={`Source ${source.n}: ${source.title}`}>
        [{source.n}]
      </a>
      {source.date && !dated ? <span className="whitespace-nowrap text-sm text-muted print:text-[9pt]"> {formatDate(new Date(source.date), "short")}</span> : null}
    </>
  );
}

/** The rivals as luggage tags. The commas are for screen readers and for paper, where this is a plain list. */
function Rivals({ names, children }: { names: string; children: React.ReactNode }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-2 print:inline">
      {names.split(/,\s*/).map((name, i, all) => (
        <span key={name} className="tag">
          {name}
          {i < all.length - 1 ? <span className="sr-only print:not-sr-only">, </span> : null}
        </span>
      ))}
      {children}
    </span>
  );
}

/** Links to each part of the brief. Only shown when the screen is wide enough to have room beside it. */
function SectionMenu({ hasSources }: { hasSources: boolean }) {
  const links = [
    ["before", "Before you walk in"],
    ["questions", "Likely questions"],
    ["role", "The role"],
    ["match", "Resume match"],
    ["company", "The company"],
    ["news", "Recent news"],
    ["ask", "Ask them"],
    ...(hasSources ? [["sources", "Sources"]] : []),
  ];
  return (
    <nav aria-label="Parts of this brief" className="no-print sticky top-8 hidden self-start lg:block">
      <ul>
        {links.map(([id, label]) => (
          <li key={id}>
            <a href={`#${id}`} className="block py-1.5 text-muted underline-offset-4 hover:text-ink hover:underline">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** `top` is shown on the sign, above the boarding pass. */
export function DossierView({ result, isSample, top }: { result: DossierResult; isSample?: boolean; top?: React.ReactNode }) {
  const { id, company, jobTitle, dossier, sources, notes, run, createdAt, plan } = result;
  const sourceByNumber = new Map(sources.map((s) => [s.n, s]));
  const facts = companyLines(dossier.company);
  const date = createdAt ? new Date(createdAt) : new Date();

  return (
    <Practice briefId={id} questions={dossier.questions} savedReady={plan?.ready} isSample={isSample}>
      <Sign tuck className="pt-2 sm:pt-6">
        <div className="min-h-11 max-sm:-mb-4">{top}</div>
      </Sign>
      <OnSign>
        <BoardingPass result={result} />
      </OnSign>
      <div className="mx-auto w-full max-w-6xl px-5 pt-4 pb-16 sm:pt-6 lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-12 print:block print:p-0">
        <SectionMenu hasSources={sources.length > 0} />

        <article className="print-sheet wrap-anywhere min-w-0">
          <div className="no-print flex flex-wrap items-center gap-x-4 gap-y-3">
            {/* A brief that couldn't be saved can't be practised, because the server reads the question from it. */}
            {id || isSample ? <PractiseButton /> : null}
            <PdfButton result={result} />
            {run ? (
              <p className="font-mono text-sm text-muted">
                Written by {run.model} in {(run.latencyMs / 1000).toFixed(1)} s
              </p>
            ) : null}
          </div>
          {id ? <InterviewPlan id={id} company={company} jobTitle={jobTitle} saved={plan} /> : null}
          {/* The PDF has this plain heading instead of the boarding pass. */}
          <header className="hidden items-baseline justify-between gap-4 print:flex">
            <h1 className="headline text-2xl">{company}</h1>
            <p className="shrink-0 text-[9.5pt] text-muted">Interview brief, {formatDate(date, "long")}</p>
          </header>

          {dossier.short ? <p className="problem mt-6 print:mt-1 print:text-[9.5pt]">{dossier.match ? SHORT_NOTE : SHORT_NOTE_NO_MATCH}</p> : null}
          {notes.length ? (
            <div className="no-print problem mt-6 space-y-1">
              {notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
          ) : null}

          <ScrollIn className="print-body mt-8 space-y-10 print:mt-2 print:space-y-0">
            <BeforeYouWalkIn dossier={dossier} />

            <Checklist briefId={id} questions={dossier.questions} savedReady={plan?.ready} isSample={isSample} />

            <Section id="role" title="The role">
              <p>{dossier.role}</p>
            </Section>

            <Section id="match" title="Resume match">
              {dossier.match ? (
                <ResumeMatch match={dossier.match} />
              ) : (
                <p className="text-muted">
                  No resume match in this brief. To get one, add your resume{dossier.short ? ", and say what the job asks for," : ""} when you make a brief.
                </p>
              )}
              {dossier.eligibility?.length ? (
                <p className="mt-4 border-t border-rule pt-4 print:mt-0 print:border-0 print:pt-0">
                  <span className="font-semibold">Eligibility, not scored: </span>
                  {dossier.eligibility.join("; ")}
                </p>
              ) : null}
            </Section>

            <Section id="company" title="The company">
              {facts.map(({ label, text, source }) => {
                const cite = <Cite source={source ? sourceByNumber.get(source) : undefined} />;
                return (
                  <p key={label}>
                    <span className="font-semibold">{label}: </span>
                    {label === COMPANY_FACTS.competitors ? <Rivals names={text}>{cite}</Rivals> : <>{text}{cite}</>}
                  </p>
                );
              })}
              {facts.length ? null : <p className="text-muted">We found no company facts we could back up with a source.</p>}
            </Section>

            <Section id="news" title="Recent news">
              {dossier.news.length ? (
                <Timeline
                  stories={dossier.news.map((item, i) => {
                    const source = sourceByNumber.get(item.source);
                    return { key: String(i), date: source?.date, text: <>{item.headline}<Cite source={source} dated /></> };
                  })}
                />
              ) : (
                <p className="text-muted">No news from the last six months found.</p>
              )}
              {id ? <NewsUpdates id={id} saved={plan} /> : null}
            </Section>

            <Section id="ask" title="Questions to ask them">
              <ul className="list-disc space-y-1 pl-5 print:space-y-0">
                {dossier.askThem.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </Section>

            {sources.length ? (
              <div className="print-if-room">
                <Section id="sources" title="Sources">
                  <ol className="print:text-[9pt] print:leading-[1.2]">
                    {sources.map((s) => (
                      // Side by side, so a long title wraps under itself and not under the number.
                      <li key={s.n} className="flex gap-1.5">
                        <span className="shrink-0 py-0.5 print:py-0">[{s.n}]</span>
                        <a href={s.url} target="_blank" rel="noreferrer" className="text-link min-w-0 py-0.5 print:py-0">
                          {s.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                </Section>
              </div>
            ) : null}
          </ScrollIn>
        </article>
      </div>
    </Practice>
  );
}
