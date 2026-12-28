"use client";

import { useEffect, useRef, useState, ViewTransition } from "react";
import { DESCRIBE_SECONDS } from "@/lib/describe";
import { timeLeft, useVoice } from "@/lib/use-voice";
import { Icon } from "./icons";
import { Waveform } from "./Waveform";

type Props = {
  text: string;
  onChange: (text: string) => void;
  onNext: (text: string, spoken: boolean) => void;
  reading: boolean; // while we work out the company and the role
  focus: boolean; // when they came back to change something
};

/** The one box on the New brief page. Talk, type or paste. What they say goes straight on, to be checked on the pass. */
export function AskBox({ text, onChange, onNext, reading, focus }: Props) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [spoken, setSpoken] = useState(false);
  const voice = useVoice({
    about: "job",
    maxSeconds: DESCRIBE_SECONDS,
    onText(transcript) {
      // After anything that is already there, so a second recording adds to the first.
      const all = [text.trim(), transcript].filter(Boolean).join(" ");
      onChange(all);
      setSpoken(true);
      onNext(all, true);
    },
  });
  const recording = voice.state === "recording";
  const busy = reading || voice.state === "starting" || voice.state === "writing";

  useEffect(() => {
    if (focus) box.current?.focus();
  }, [focus]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() && !busy && !recording) onNext(text, spoken);
      }}
    >
      {/* The same name as the boarding pass, so the box turns into it. */}
      <ViewTransition name="pass" share="travel" default="none">
        <div className={`ask ${voice.hasMic ? "" : "ask-one"}`}>
          <div className="ask-box">
            {recording ? (
              <div className="px-5 py-4">
                <Waveform level={voice.level} className="h-20">
                  <p>{timeLeft(voice)}</p>
                </Waveform>
              </div>
            ) : (
              <textarea
                ref={box}
                id="job"
                aria-label="Where's your interview?"
                aria-describedby="job-help"
                required
                maxLength={20_000}
                value={text}
                readOnly={busy}
                onChange={(e) => onChange(e.target.value)}
                onPaste={() => setSpoken(false)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault(); // Enter goes on, and Shift+Enter starts a new line
                  e.currentTarget.form?.requestSubmit();
                }}
                placeholder="e.g. Data analyst interview at Blinkit, they want SQL and Excel"
                className={text.length > 200 ? "text-lg" : "text-xl sm:text-2xl"}
              />
            )}
            <p role="status" className={busy ? "absolute inset-x-0 bottom-0 bg-sheet px-5 pt-1 pb-3 font-semibold" : ""}>
              {voice.state === "writing" ? "Writing down what you said..." : reading ? "Filling in your pass..." : ""}
            </p>
          </div>
          {recording ? (
            <>
              <button type="button" onClick={voice.finish} className="ask-tile">
                <Icon name="stop" className="size-8" />
                Done
              </button>
              <button type="button" onClick={voice.cancel} className="ask-tile">
                <Icon name="close" className="size-8" />
                Cancel
              </button>
            </>
          ) : (
            <>
              {voice.hasMic ? (
                <button type="button" onClick={voice.record} disabled={busy} className="ask-tile">
                  <Icon name="mic" className="size-9" />
                  Say it
                </button>
              ) : null}
              <button disabled={busy} className={`ask-tile ${voice.hasMic ? "" : "max-md:col-span-2"}`}>
                <Icon name="arrow" className="size-9" />
                Next
              </button>
            </>
          )}
        </div>
      </ViewTransition>
      {voice.error ? <p role="alert" className="problem mt-4">{voice.error}</p> : null}
    </form>
  );
}
