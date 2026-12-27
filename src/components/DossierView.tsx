import { formatDate } from "@/lib/date";
import type { DossierResult } from "@/lib/types";
import { BeforeYouWalkIn } from "./BeforeYouWalkIn";
import { BoardingPass } from "./BoardingPass";
import { PracticeQuestion } from "./PracticeQuestion";
import { PrintButton } from "./PrintButton";
import { ResumeMatch } from "./ResumeMatch";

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

export function DossierView({ result }: { result: DossierResult }) {
  const { id, company, dossier, sources, notes, run, createdAt } = result;
  const sourceByNumber = new Map(sources.map((s) => [s.n, s]));
  const date = createdAt ? new Date(createdAt) : new Date();

  return (
    <div className="w-full lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-12 print:block">
      <SectionMenu hasSources={sources.length > 0} />

      <article className="print-sheet wrap-anywhere min-w-0">
        <BoardingPass result={result} date={date} />
        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3">
          <PrintButton />
          {run ? (
            <p className="font-mono text-sm text-muted">
              Written by {run.model} in {(run.latencyMs / 1000).toFixed(1)} s
            </p>
          ) : null}
        </div>
        {/* The PDF has this plain heading instead of the boarding pass. */}
        <header className="hidden items-baseline justify-between gap-4 print:flex">
          <h1 className="headline text-2xl">{company}</h1>
          <p className="shrink-0 text-[9.5pt] text-muted">Interview brief, {formatDate(date, "long")}</p>
        </header>

        {notes.length ? (
          <div className="no-print problem mt-6 space-y-1">
            {notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        ) : null}

        <div className="print-body mt-8 space-y-10 print:mt-2 print:space-y-0">
          <BeforeYouWalkIn dossier={dossier} showScore={false} />

          {/* Not a <Section>, because the cards use the full width. */}
          <section id="questions" aria-labelledby="questions-title" className="scroll-mt-6 print:border-t print:border-rule print:pt-2">
            <h2 id="questions-title" className="headline text-2xl print:text-[11pt]">Likely questions</h2>
            <ol className="mt-4 space-y-3 print:mt-1 print:list-decimal print:space-y-0.5 print:pl-5 print:text-[9.5pt] print:leading-[1.3]">
              {dossier.questions.map((q, i) => (
                <li
                  key={i}
                  id={`q${i + 1}`}
                  className="scroll-mt-6 rounded-lg border border-rule bg-sheet p-4 sm:p-5 print:border-0 print:p-0"
                >
                  <div className="flex items-baseline gap-4 print:block">
                    <span aria-hidden className="headline w-5 shrink-0 text-2xl print:hidden">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-semibold leading-snug print:text-[9.5pt] print:font-normal">{q}</p>
                      {/* Practice needs a saved brief, because the server reads the question from it. */}
                      {id ? <PracticeQuestion dossierId={id} index={i} question={q} /> : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <Section id="role" title="The role">
            <p>{dossier.role}</p>
          </Section>

          <Section id="match" title="Resume match">
            {dossier.match ? (
              <ResumeMatch match={dossier.match} />
            ) : (
              <p className="text-muted">No resume match in this brief. To get one, add your resume when you make a brief.</p>
            )}
          </Section>

          <Section id="company" title="The company">
            <p>{dossier.company.summary}</p>
            <p>
              <span className="font-semibold">Customers: </span>
              {dossier.company.customers}
            </p>
            <p>
              <span className="font-semibold">Size and stage: </span>
              {dossier.company.stage}
            </p>
          </Section>

          <Section id="news" title="Recent news">
            {dossier.news.length ? (
              <ul className="list-disc space-y-1 pl-5 print:space-y-0">
                {dossier.news.map((item, i) => {
                  const src = sourceByNumber.get(item.source);
                  return (
                    <li key={i}>
                      {item.headline}{" "}
                      {src ? (
                        <a href={src.url} target="_blank" rel="noreferrer" className="text-link" aria-label={`Source ${src.n}: ${src.title}`}>
                          [{src.n}]
                        </a>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted">No recent news found.</p>
            )}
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
                <ol className="print:text-[9pt]">
                  {sources.map((s) => (
                    <li key={s.n}>
                      [{s.n}]{" "}
                      <a href={s.url} target="_blank" rel="noreferrer" className="text-link inline-block py-0.5 print:py-0">
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </Section>
            </div>
          ) : null}
        </div>
      </article>
    </div>
  );
}
