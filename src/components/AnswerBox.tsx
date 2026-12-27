"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MAX_SECONDS } from "@/lib/audio";
import { post } from "@/lib/post";
import { canRecord, micProblem, startRecording, type Recording } from "@/lib/recorder";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBusy: (busy: boolean) => void; // true while recording or turning it into text, so nothing is sent too early
  disabled?: boolean;
  about?: "job"; // they are describing a job, not answering a question
  maxSeconds?: number;
  minLength?: number;
  rows?: number;
  placeholder?: string;
};

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function MicIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="mr-1.5 inline size-4 align-[-3px]">
      <rect x="5.75" y="1.5" width="4.5" height="8" rx="2.25" />
      <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" />
    </svg>
  );
}

/**
 * A box to answer in, by typing or by voice. Speech becomes text in the same box, so it can always be read and
 * corrected, and nothing uses it until a button is pressed.
 */
export function AnswerBox({ id, label, value, onChange, onBusy, disabled, about, maxSeconds = MAX_SECONDS, minLength = 20, rows = 5, placeholder }: Props) {
  const [state, setState] = useState<"idle" | "starting" | "recording" | "writing">("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [heard, setHeard] = useState(false);
  const hasMic = useSyncExternalStore(() => () => {}, canRecord, () => false);
  const box = useRef<HTMLTextAreaElement>(null);
  const recording = useRef<Recording | null>(null);
  const wanted = useRef(false); // false again if they leave while the browser is still asking for the microphone
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const busy = state !== "idle";
  useEffect(() => onBusy(busy), [busy, onBusy]);

  // Never keep listening out of sight: stop when the question is closed or the page is left.
  useEffect(() => {
    const question = box.current?.closest("details");
    const leave = () => {
      wanted.current = false;
      recording.current?.cancel();
      recording.current = null;
    };
    const onToggle = () => {
      if (question?.open) return;
      if (recording.current) setState("idle");
      leave();
    };
    question?.addEventListener("toggle", onToggle);
    return () => {
      question?.removeEventListener("toggle", onToggle);
      leave();
    };
  }, []);

  async function record() {
    setError("");
    setHeard(false);
    setSeconds(0);
    setState("starting");
    window.speechSynthesis?.cancel(); // don't record the browser's own voice
    wanted.current = true;
    try {
      const started = await startRecording(setSeconds, finish, maxSeconds);
      if (!wanted.current) {
        started.cancel();
        setState("idle");
        return;
      }
      recording.current = started;
      setState("recording");
    } catch (err) {
      setState("idle");
      setError(micProblem(err));
    }
  }

  function cancel() {
    recording.current?.cancel();
    recording.current = null;
    setState("idle");
  }

  async function finish() {
    const done = recording.current;
    if (!done) return;
    recording.current = null;
    setState("writing");
    write(await done.finish());
  }

  async function write(audio: Blob) {
    try {
      const body = new FormData();
      body.set("audio", audio);
      if (about) body.set("about", about);
      const { transcript } = await post<{ transcript: string }>("/api/transcribe", { body });
      if (!transcript) {
        setError("We didn't hear anything. Check your microphone and try again, or type instead.");
        return;
      }
      // After anything that is already there, so a second recording adds to the first.
      onChange([latest.current.trim(), transcript].filter(Boolean).join(" ").slice(0, 4000));
      setHeard(true);
      box.current?.focus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setState("idle");
    }
  }

  return (
    <div className="space-y-3">
      <textarea
        ref={box}
        id={id}
        aria-label={label}
        required
        minLength={minLength}
        maxLength={4000}
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? (hasMic ? "Type it, or answer aloud" : "Write it the way you would say it")}
        className="field resize-y"
      />
      {hasMic ? (
        <div className="flex flex-wrap items-center gap-3">
          {state === "recording" ? (
            <>
              <button type="button" onClick={finish} className="btn-main px-4 py-1.5 text-sm">Stop and write it down</button>
              <button type="button" onClick={cancel} className="btn-plain text-sm">Cancel</button>
            </>
          ) : (
            <button type="button" onClick={record} disabled={disabled || busy} className="btn-plain text-sm">
              <MicIcon />
              {state === "writing" ? "Writing it down..." : state === "starting" ? "Starting..." : about ? "Say it aloud" : "Answer aloud"}
            </button>
          )}
          {state === "recording" ? (
            <p className="font-mono text-sm">
              <span className="sr-only">Recording </span>
              {clock(seconds)} of {clock(maxSeconds)}
            </p>
          ) : null}
          {/* Said once when it changes, not every second. */}
          <p role="status" className={state === "recording" ? "sr-only" : "text-sm text-muted"}>
            {state === "recording" ? "Recording started" : heard ? "This is what we heard. Fix anything that's wrong." : ""}
          </p>
        </div>
      ) : null}
      {error ? <p role="alert" className="problem">{error}</p> : null}
    </div>
  );
}
