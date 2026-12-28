"use client";

import { useEffect } from "react";
import { ROUNDS, isQuote, type FollowUp, type Scorecard } from "@/lib/pushback";
import { hush, say, setMuted, useMuted } from "@/lib/voice-out";
import { AnswerBox } from "./AnswerBox";
import { Challenge } from "./Challenge";
import { Icon } from "./icons";
import { Room, Said } from "./Room";
import { ScoreRows } from "./ScoreRows";

/** One practice: a question, your answer, and every pushback and reply so far. */
export type Talk = {
  index: number; // which question
  said: string[]; // your answer, then your replies
  asked: FollowUp[];
  card: Scorecard | null;
  loading: boolean;
  error: string;
};

type Props = {
  talk: Talk;
  question: string;
  count: number; // how many questions there are
  draft: string;
  setDraft: (text: string) => void;
  onSend: () => void;
  isReady: boolean;
  setReady: (isReady: boolean) => void;
  onAgain: () => void;
  onNext: () => void;
  onLeave: () => void;
};

/** The room with a real practice in it. What happens when you press something is decided in Practice.tsx. */
export function InterviewRoom({ talk, question, count, draft, setDraft, onSend, isReady, setReady, onAgain, onNext, onLeave }: Props) {
  const { said, asked, card, loading, error } = talk;
  const muted = useMuted();
  const latest = asked.at(-1);
  const words = card ? card.fix : (latest?.followUp ?? question);

  // Every question is read aloud, but not the scorecard.
  useEffect(() => {
    if (!card) say(words);
    return hush;
  }, [words, card]);

  if (card) {
    return (
      <Room
        label="Your scorecard"
        above="Fix this first"
        heading={words}
        onLeave={onLeave}
        wall={
          <>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={onAgain} className="btn-main">Try it again</button>
              <button type="button" onClick={onNext} className="btn-plain px-4 py-2.5">Next question</button>
            </div>
            <label className="mt-6 flex w-fit cursor-pointer items-center gap-3 font-semibold">
              <input type="checkbox" checked={isReady} onChange={(e) => setReady(e.target.checked)} className="tick tick-now" />
              I&apos;m ready for this question
            </label>
          </>
        }
      >
        <ScoreRows card={card} />
      </Room>
    );
  }

  // The claim can come from any answer so far, so show the newest one it is in.
  const challenged = loading ? undefined : latest;
  const text = challenged ? (said.findLast((words) => isQuote(challenged.claim, words)) ?? said.at(-1)) : said.at(-1);

  return (
    <Room
      label={latest ? `Pushback ${asked.length} of ${ROUNDS}` : `Question ${talk.index + 1} of ${count}`}
      heading={words}
      onLeave={onLeave}
      wallTop={
        <button
          type="button"
          onClick={() => {
            setMuted(!muted);
            if (muted) say(words);
          }}
          className="flex cursor-pointer items-center gap-2 px-2 py-2 underline-offset-4 hover:underline"
        >
          <Icon name={muted ? "muted" : "sound"} />
          <span className="max-sm:sr-only">{muted ? "Unmute" : "Mute"}</span>
        </button>
      }
      wall={<p role="status" className="text-lg font-semibold lg:mt-4 lg:min-h-7">{loading ? "Thinking..." : ""}</p>}
    >
      {text ? (
        <Said title="What you said">
          <Challenge key={text} text={text} claim={challenged?.claim} arrives />
        </Said>
      ) : null}
      {loading ? null : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
          className={`your-turn ${text ? "" : "lg:my-auto"}`}
        >
          <p className="mb-2 font-mono text-sm font-bold">Your turn</p>
          <AnswerBox key={said.length} id="room-answer" label={`Your answer to: ${words}`} value={draft} onChange={setDraft} big>
            <button className={draft ? "btn-main" : "btn-plain px-4 py-2.5"}>{asked.length < ROUNDS ? "Send" : "Send and see my scorecard"}</button>
          </AnswerBox>
          {error ? <p role="alert" className="problem mt-3">{error}</p> : null}
          {text ? null : (
            <p className="mt-5 max-w-[56ch] text-sm text-muted">
              The interviewer picks your weakest claim and pushes back, twice. We don&apos;t save your recording or your answer.
              Recordings go to Google to be turned into text, and answers go to Google or Groq. Google may use them to improve its
              products and people there may review them, so leave out anything private.
            </p>
          )}
        </form>
      )}
    </Room>
  );
}
