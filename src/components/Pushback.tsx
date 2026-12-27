"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { post } from "@/lib/post";
import { ROUNDS, SCORES, type FollowUp, type Round, type Scorecard } from "@/lib/pushback";
import { AnswerBox } from "./AnswerBox";

type Props = { dossierId: string; index: number; answer: string; first: FollowUp; onClose: () => void };
type Reply = { followUp?: FollowUp; scorecard?: Scorecard };

/** Asks for the next follow-up, or for the scorecard once every round has a reply. */
export const askPushback = (dossierId: string, questionIndex: number, answer: string, rounds: Round[]) =>
  post<Reply>("/api/pushback", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dossierId, questionIndex, answer, rounds }),
  });

const MUTE = "mute-questions";
const CHANGED = "mute-changed";
let mutedNow = false; // for browsers that don't allow saving

function isMuted() {
  try {
    return localStorage.getItem(MUTE) === "yes";
  } catch {
    return mutedNow;
  }
}

function onMuteChange(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/** The browser's own voice. It works without us sending the text anywhere. */
function say(text: string) {
  if (!("speechSynthesis" in window) || isMuted()) return;
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-IN";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
}

/** iPhones only let a page talk if it first did so in reply to a tap. This says nothing, but counts. */
export function unlockVoice() {
  window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
}

/** Two rounds of pushback on one answer, then the scorecard. All of it is gone when the page is closed. */
export function Pushback({ dossierId, index, answer, first, onClose }: Props) {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [current, setCurrent] = useState<FollowUp | null>(first);
  const [reply, setReply] = useState("");
  const [recording, setRecording] = useState(false);
  const [card, setCard] = useState<Scorecard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const muted = useSyncExternalStore(onMuteChange, isMuted, () => false);
  const top = useRef<HTMLDivElement>(null);

  // Each new question is read aloud and gets the focus, so nobody has to go looking for it.
  useEffect(() => {
    top.current?.focus();
    if (current) say(current.followUp);
    return () => window.speechSynthesis?.cancel();
  }, [current, card]);

  function toggleMute() {
    mutedNow = !muted;
    try {
      localStorage.setItem(MUTE, mutedNow ? "yes" : "no");
    } catch {
      // Remembered until the page is closed.
    }
    window.dispatchEvent(new Event(CHANGED));
    if (mutedNow) window.speechSynthesis?.cancel();
    else if (current) say(current.followUp);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!current) return;
    setError("");
    setLoading(true);
    const done = [...rounds, { followUp: current.followUp, reply }];
    try {
      const next = await askPushback(dossierId, index, answer, done);
      setRounds(done);
      setReply("");
      setCurrent(next.followUp ?? null);
      setCard(next.scorecard ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <dl className="space-y-3 border-l-4 border-rule pl-4">
        <Said name="Your answer" words={answer} />
        {rounds.map((r, i) => (
          <div key={i} className="space-y-3">
            <Said name="They pushed back" words={r.followUp} />
            <Said name="You replied" words={r.reply} />
          </div>
        ))}
      </dl>

      <div ref={top} tabIndex={-1} className="outline-none">
        {current ? (
          <form onSubmit={submit} className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 className="font-mono text-sm text-muted">
                Pushback {rounds.length + 1} of {ROUNDS}
              </h3>
              <button type="button" onClick={toggleMute} className="btn-plain text-sm">
                {muted ? "Unmute voice" : "Mute voice"}
              </button>
            </div>
            <p className="text-muted">
              You said: <q className="text-ink">{current.claim}</q>
            </p>
            <p className="text-lg font-semibold leading-snug">{current.followUp}</p>
            <AnswerBox
              key={rounds.length}
              id={`reply-${index}`}
              label={`Your reply to: ${current.followUp}`}
              value={reply}
              onChange={setReply}
              onBusy={setRecording}
              disabled={loading}
            />
            <div className="flex flex-wrap gap-3">
              <button disabled={loading || recording} className="btn-plain text-sm">
                {loading ? "Thinking..." : rounds.length + 1 < ROUNDS ? "Send reply" : "Send reply and see my scorecard"}
              </button>
              <button type="button" onClick={onClose} disabled={loading} className="btn-plain text-sm">Stop</button>
            </div>
            {error ? <p role="alert" className="problem">{error}</p> : null}
          </form>
        ) : null}

        {card ? (
          <section aria-label="Your scorecard" className="space-y-4">
            <h3 className="headline text-2xl">Your scorecard</h3>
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
            <button onClick={onClose} className="btn-plain text-sm">Practice this question again</button>
          </section>
        ) : null}
      </div>
    </div>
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
