import { formatDate } from "@/lib/date";
import type { DossierResult } from "@/lib/types";
import { PracticeQuestion } from "./PracticeQuestion";
import { PrintButton } from "./PrintButton";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-rule pt-5 break-inside-avoid print:pt-2">
      <h2 className="text-lg font-semibold print:text-[11pt]">{title}</h2>
      <div className="mt-2 space-y-2 leading-relaxed print:mt-1 print:space-y-1 print:text-[9.5pt] print:leading-snug">
        {children}
      </div>
    </section>
  );
}

export function DossierView({ result }: { result: DossierResult }) {
  const { id, company, dossier, sources, notes, run, createdAt } = result;
  const sourceByNumber = new Map(sources.map((s) => [s.n, s]));
  const date = createdAt ? new Date(createdAt) : new Date();

  return (
    <article className="print-sheet wrap-anywhere mx-auto w-full max-w-3xl rounded-lg border border-rule bg-sheet p-5 sm:p-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{company}</h1>
          <p className="mt-1 text-sm text-muted">
            Interview brief, {formatDate(date, "long")}
            {run ? ` · ${run.model}, ${(run.latencyMs / 1000).toFixed(1)} s` : null}
          </p>
        </div>
        <PrintButton />
      </header>

      {notes.length ? (
        <div className="no-print mt-5 rounded-md bg-warn-soft px-4 py-3 text-sm text-warn">
          {notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      ) : null}

      <div className="mt-6 space-y-6 print:mt-3 print:space-y-3">
        <Section title="Company in brief">
          <p>{dossier.company.summary}</p>
          <p>
            <span className="font-medium">Customers: </span>
            {dossier.company.customers}
          </p>
          <p>
            <span className="font-medium">Size and stage: </span>
            {dossier.company.stage}
          </p>
        </Section>

        <Section title="Recent news">
          {dossier.news.length ? (
            <ul className="list-disc space-y-1 pl-5">
              {dossier.news.map((item, i) => {
                const src = sourceByNumber.get(item.source);
                return (
                  <li key={i}>
                    {item.headline}{" "}
                    {src ? (
                      <a href={src.url} target="_blank" rel="noreferrer" className="text-accent">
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

        <Section title="The role">
          <p>{dossier.role}</p>
        </Section>

        <Section title="Likely questions">
          <ol className="list-decimal space-y-1 pl-5">
            {dossier.questions.map((q, i) => (
              <li key={i}>
                {q}
                {/* Practice needs a saved brief, because the server reads the question from it. */}
                {id ? <PracticeQuestion dossierId={id} index={i} question={q} /> : null}
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Resume match">
          {dossier.match ? (
            <>
              <p>
                <span className="text-2xl font-semibold text-accent">{dossier.match.score}</span>
                <span className="text-muted"> / 10</span>
              </p>
              <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
                <div>
                  <p className="font-medium">Strengths</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {dossier.match.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-medium">Gaps</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {dossier.match.gaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : (
            <p className="text-muted">No resume match in this brief. To get one, add your resume when you make a brief.</p>
          )}
        </Section>

        <Section title="Questions to ask them">
          <ul className="list-disc space-y-1 pl-5">
            {dossier.askThem.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </Section>

        {sources.length ? (
          <footer className="border-t border-rule pt-4 text-sm text-muted print:pt-2 print:text-[8pt]">
            <p className="font-medium text-ink">Sources</p>
            <ol className="mt-1 space-y-0.5">
              {sources.map((s) => (
                <li key={s.n}>
                  [{s.n}]{" "}
                  <a href={s.url} target="_blank" rel="noreferrer" className="inline-block py-0.5 underline-offset-2 hover:underline print:py-0">
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </footer>
        ) : null}
      </div>
    </article>
  );
}
