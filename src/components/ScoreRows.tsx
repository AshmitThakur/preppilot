import { lowestScore, SCORES, type Scorecard } from "@/lib/pushback";

/** The four scores. The lowest comes first and the wall's yellow reaches into it, because that is the one to fix. */
export function ScoreRows({ card }: { card: Scorecard }) {
  const lowest = lowestScore(card);
  const keys = Object.keys(SCORES) as (keyof typeof SCORES)[];
  const order = lowest ? [lowest, ...keys.filter((key) => key !== lowest)] : keys;

  return (
    <dl className="said lg:my-auto lg:py-14">
      {order.map((key) => (
        <div key={key} className={`score ${key === lowest ? "score-lowest" : ""}`}>
          <dt className="contents">
            <span className="score-number headline">
              {card[key].score}
              <span className="font-mono text-base font-normal tracking-normal">/5</span>
            </span>
            <span className="score-name">
              {SCORES[key]}
              {key === lowest ? <span className="font-mono text-sm font-normal">Your lowest</span> : null}
            </span>
          </dt>
          <dd className="score-why">
            <p>{card[key].reason}</p>
            <p className="score-quote">
              You said: <q>{card[key].quote}</q>
            </p>
          </dd>
        </div>
      ))}
    </dl>
  );
}
