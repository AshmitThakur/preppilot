import { SCORES, type Round, type Scorecard } from "@/lib/pushback";
import { pushbackExample } from "@/lib/pushback-example";

/** What was said so far: the answer, then each pushback and reply. */
export function Conversation({ answer, rounds }: { answer: string; rounds: Round[] }) {
  return (
    <dl className="space-y-3 border-l-4 border-rule pl-4">
      <Said name="Your answer" words={answer} />
      {rounds.map((r, i) => (
        <div key={i} className="space-y-3">
          <Said name="They pushed back" words={r.followUp} />
          <Said name="You replied" words={r.reply} />
        </div>
      ))}
    </dl>
  );
}

function Said({ name, words }: { name: string; words: string }) {
  return (
    <div>
      <dt className="font-mono text-sm text-muted">{name}</dt>
      <dd className="whitespace-pre-line">{words}</dd>
    </div>
  );
}

export function ScorecardView({ card, title = "Your scorecard" }: { card: Scorecard; title?: string }) {
  return (
    <section aria-label={title} className="space-y-4">
      <h3 className="headline text-2xl">{title}</h3>
      <dl className="divide-y divide-rule border-y border-rule">
        {(Object.keys(SCORES) as (keyof typeof SCORES)[]).map((key) => (
          <div key={key} className="py-3 sm:grid sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="flex items-baseline justify-between gap-3 sm:block">
              <span className="font-semibold">{SCORES[key]}</span>
              <span className="font-mono text-sm sm:block">
                <span className="text-xl font-bold">{card[key].score}</span>/5
              </span>
            </dt>
            <dd className="mt-1 space-y-1 sm:mt-0">
              <p>{card[key].reason}</p>
              <p className="text-muted">
                You said: <q>{card[key].quote}</q>
              </p>
            </dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="font-semibold">Fix this first</p>
        <p className="mt-1 text-lg leading-relaxed"><mark>{card.fix}</mark></p>
      </div>
    </section>
  );
}

/** The written example, for the landing page and the sample brief. `under` is the question it is shown under, if any. */
export function PushbackExample({ className = "", under }: { className?: string; under?: string }) {
  const { question, answer, rounds, card } = pushbackExample;
  return (
    <div className={className}>
      <div className="space-y-4">
        {question !== under ? (
          <p>
            <span className="block font-mono text-sm text-muted">They asked</span>
            <span className="text-lg font-semibold leading-snug">{question}</span>
          </p>
        ) : null}
        <Conversation answer={answer} rounds={rounds} />
      </div>
      <ScorecardView card={card} title="The scorecard" />
    </div>
  );
}
