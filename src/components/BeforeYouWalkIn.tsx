import type { Dossier } from "@/lib/schema";

/**
 * The box at the top of a brief: what to look at if you only have a minute.
 * Everything here is already in the brief, so without a resume match it is simply the three questions.
 * `base` is the page the question links point to, for when the box is shown somewhere else.
 * `showScore` is off in a brief, because the boarding pass right above already has the score.
 */
export function BeforeYouWalkIn({
  dossier,
  base = "",
  showScore = true,
}: {
  dossier: Dossier;
  base?: string;
  showScore?: boolean;
}) {
  const { match, questions } = dossier;
  const gap = match?.gaps[0];

  return (
    <section
      id="before"
      aria-labelledby="before-title"
      className="no-print wrap-anywhere scroll-mt-6 rounded-lg border-2 border-sign bg-sheet p-5 sm:p-8"
    >
      <h2 id="before-title" className="headline text-2xl sm:text-3xl">Before you walk in</h2>

      {match && (showScore || gap) ? (
        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
          {showScore ? (
            <p className="w-fit shrink-0 bg-mark px-4 py-3 text-on-mark">
              <span className="headline text-5xl text-on-mark">{match.score}</span>
              <span className="text-xl font-bold">/10</span>
              <span className="block text-sm font-semibold">resume match</span>
            </p>
          ) : null}
          {gap ? (
            <div>
              <p className="font-semibold">Prepare for this gap</p>
              <p className="mt-1 text-xl leading-relaxed">
                <mark>{gap}</mark>
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <h3 className="mt-6 font-semibold">Have an answer ready for these</h3>
      <ol className="mt-2">
        {questions.slice(0, 3).map((question, i) => (
          <li key={i} className="flex items-baseline gap-4 border-t border-rule py-3 last:pb-0">
            <span aria-hidden className="headline w-5 shrink-0 text-2xl">{i + 1}</span>
            <a href={`${base}#q${i + 1}`} className="text-lg leading-snug underline-offset-4 hover:underline">
              {question}
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
