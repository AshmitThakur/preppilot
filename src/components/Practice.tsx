"use client";

import { createContext, useContext, useRef, useState } from "react";
import { post } from "@/lib/post";
import type { FollowUp, Scorecard } from "@/lib/pushback";
import { firstUnready } from "@/lib/questions";
import { useReady } from "@/lib/ready";
import { hush, unlockVoice } from "@/lib/voice-out";
import { ExampleRoom } from "./ExampleRoom";
import { InterviewRoom, type Talk } from "./InterviewRoom";

type Shared = {
  answers: Record<number, string>;
  setAnswer: (index: number, answer: string) => void;
  /** Opens the interview room on a question, or on the first one that isn't ready. */
  open: (index?: number) => void;
  /** Opens the room and has the answer that is already written challenged right away. */
  pushBack: (index: number) => void;
};

const PracticeContext = createContext<Shared | null>(null);

export function usePractice(): Shared {
  const shared = useContext(PracticeContext);
  if (!shared) throw new Error("usePractice only works inside <Practice>");
  return shared;
}

type Props = { briefId: string | null; questions: string[]; savedReady?: number[]; isSample?: boolean; children: React.ReactNode };

const start = (index: number): Talk => ({ index, said: [], asked: [], card: null, loading: false, error: "" });

/**
 * Around a brief: keeps the answers people write, and runs the interview room. An answer started in the room is also
 * there in the list of questions, and the other way round. All of it is gone when the page is closed.
 */
export function Practice({ briefId, questions, savedReady, isSample, children }: Props) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [reply, setReply] = useState("");
  const [talk, setTalk] = useState<Talk | null>(null);
  const [example, setExample] = useState(false);
  const { ready, setReady } = useReady(briefId, questions, savedReady);
  const visit = useRef(0); // so a late answer from a practice they left isn't put in the next one

  const setAnswer = (index: number, answer: string) => setAnswers((all) => ({ ...all, [index]: answer }));

  function enter(index: number) {
    visit.current++;
    unlockVoice();
    setReply("");
    setTalk(start(index));
  }

  function leave() {
    visit.current++;
    hush();
    setTalk(null);
  }

  /** Sends what was said, and shows the next pushback, or the scorecard after the last one. */
  async function send(before: Talk, words: string) {
    const said = [...before.said, words.trim()];
    const mine = visit.current;
    setTalk({ ...before, said, loading: true, error: "" });
    try {
      const next = await post<{ followUp?: FollowUp; scorecard?: Scorecard }>("/api/pushback", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dossierId: briefId,
          questionIndex: before.index,
          answer: said[0],
          rounds: before.asked.map(({ followUp }, i) => ({ followUp, reply: said[i + 1] })),
        }),
      });
      if (visit.current !== mine) return;
      setReply("");
      setTalk({ ...before, said, error: "", asked: next.followUp ? [...before.asked, next.followUp] : before.asked, card: next.scorecard ?? null });
    } catch (err) {
      // Back to the box with their words still in it, so they can send them again.
      if (visit.current === mine) setTalk({ ...before, error: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  const shared: Shared = {
    answers,
    setAnswer,
    open: (index = firstUnready(ready, questions.length)) => (isSample ? setExample(true) : enter(index)),
    pushBack(index) {
      enter(index);
      send(start(index), answers[index] ?? "");
    },
  };

  const isFirst = !talk?.said.length;
  return (
    <PracticeContext value={shared}>
      {children}
      {example ? <ExampleRoom onLeave={() => setExample(false)} /> : null}
      {talk ? (
        <InterviewRoom
          talk={talk}
          question={questions[talk.index]}
          count={questions.length}
          draft={isFirst ? (answers[talk.index] ?? "") : reply}
          setDraft={(text) => (isFirst ? setAnswer(talk.index, text) : setReply(text))}
          onSend={() => send(talk, isFirst ? (answers[talk.index] ?? "") : reply)}
          isReady={ready.includes(talk.index)}
          setReady={(isReady) => setReady(talk.index, isReady)}
          onAgain={() => enter(talk.index)}
          onNext={() => enter(firstUnready([...ready, talk.index], questions.length))}
          onLeave={leave}
        />
      ) : null}
    </PracticeContext>
  );
}
