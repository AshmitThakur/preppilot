"use client";

import { useState } from "react";
import Link from "next/link";
import { ROUNDS } from "@/lib/pushback";
import { pushbackExample } from "@/lib/pushback-example";
import { useAfter } from "@/lib/use-after";
import { Challenge } from "./Challenge";
import { Icon } from "./icons";
import { Room, Said } from "./Room";
import { ScoreRows } from "./ScoreRows";

/** The interview room for people who aren't signed in: a finished practice with made-up answers, to click through. */
export function ExampleRoom({ onLeave }: { onLeave: () => void }) {
  const { question, answer, rounds, card } = pushbackExample;
  const [step, setStep] = useState(0);
  const challenged = useAfter(1100, step);

  if (step === ROUNDS) {
    return (
      <Room
        label="Example scorecard"
        above="Fix this first"
        heading={card.fix}
        onLeave={onLeave}
        wall={
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/login" className="btn-main">Practise my own answers</Link>
            <button type="button" onClick={() => setStep(0)} className="btn-plain px-4 py-2.5">See it again</button>
          </div>
        }
      >
        <ScoreRows card={card} />
      </Room>
    );
  }

  const { claim, followUp, reply } = rounds[step];
  return (
    <Room
      label={challenged ? `Pushback ${step + 1} of ${ROUNDS}` : "An example"}
      heading={challenged ? followUp : step ? rounds[step - 1].followUp : question}
      onLeave={onLeave}
    >
      <Said title="A made-up answer">
        <Challenge key={step} text={step ? rounds[step - 1].reply : answer} claim={claim} shown={challenged} />
      </Said>
      <div className={`your-turn ${challenged ? "" : "invisible"}`}>
        <p className="mb-2 font-mono text-sm text-muted">The reply</p>
        <p className="text-lg leading-snug">{reply}</p>
        <button type="button" onClick={() => setStep(step + 1)} className="btn-main mt-5">
          {step + 1 < ROUNDS ? "Next pushback" : "See the scorecard"}
          <Icon name="arrow" className="ml-3 inline size-5 align-[-4px]" />
        </button>
      </div>
    </Room>
  );
}
