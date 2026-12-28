"use client";

import { useEffect, useRef, useState } from "react";
import { timeLeft, useVoice } from "@/lib/use-voice";
import { Icon } from "./icons";
import { Waveform } from "./Waveform";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  big?: boolean; // in the interview room, where answering aloud is the main thing
  children: React.ReactNode; // the buttons that send it. Hidden while recording, so nothing is sent too early
};

/**
 * A box to answer in, by typing or by voice. Speech becomes text in the same box, so it can always be read and
 * corrected, and nothing uses it until a button is pressed.
 */
export function AnswerBox({ id, label, value, onChange, disabled, big, children }: Props) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [heard, setHeard] = useState(0); // how many times speech was added
  const voice = useVoice({
    onText(transcript) {
      // After anything that is already there, so a second recording adds to the first.
      onChange([value.trim(), transcript].filter(Boolean).join(" ").slice(0, 4000));
      setHeard((times) => times + 1);
    },
  });
  const { state, cancel } = voice;
  const busy = state !== "idle";
  const button = big ? "btn-main" : "btn-main px-4 py-1.5 text-sm";
  const plain = big ? "btn-plain px-4 py-2.5" : "btn-plain text-sm";

  // Go to the words, to check them. They can only be reached once the box is no longer busy.
  useEffect(() => {
    if (heard && !busy) box.current?.focus();
  }, [heard, busy]);

  // Never keep listening out of sight: stop when the question is closed.
  useEffect(() => {
    const question = box.current?.closest("details");
    const onToggle = () => {
      if (!question?.open) cancel();
    };
    question?.addEventListener("toggle", onToggle);
    return () => question?.removeEventListener("toggle", onToggle);
  }, [cancel]);

  return (
    <div className="space-y-3">
      <div hidden={state === "recording"}>
        <textarea
          ref={box}
          id={id}
          aria-label={label}
          required
          minLength={20}
          maxLength={4000}
          rows={big ? 3 : 5}
          value={value}
          disabled={disabled || busy}
          onChange={(e) => onChange(e.target.value)}
          placeholder={voice.hasMic ? "Type it, or answer aloud" : "Write it the way you would say it"}
          className={`field resize-y ${big ? "max-h-[30dvh] text-lg" : ""}`}
        />
      </div>

      {state === "recording" ? (
        <>
          <Waveform level={voice.level} className={big ? "h-20 sm:h-28" : "h-16"}>
            <p>{timeLeft(voice)}</p>
          </Waveform>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={voice.finish} className={button}>
              <Icon name="stop" className="mr-2 inline size-4 align-[-2px]" />
              Done talking
            </button>
            <button type="button" onClick={cancel} className={plain}>Cancel</button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {voice.hasMic ? (
            <button type="button" onClick={voice.record} disabled={disabled || busy} className={big && !value ? button : plain}>
              <Icon name="mic" className="mr-1.5 inline size-4 align-[-3px]" />
              {state === "writing" ? "Writing it down..." : state === "starting" ? "Starting..." : "Answer aloud"}
            </button>
          ) : null}
          {busy ? null : children}
          <p role="status" className="text-sm text-muted">{heard && !busy ? "This is what we heard. Fix anything that's wrong." : ""}</p>
        </div>
      )}
      {voice.error ? <p role="alert" className="problem">{voice.error}</p> : null}
    </div>
  );
}
