import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MAX_SECONDS } from "./audio";
import { post } from "./post";
import { canRecord, micProblem, startRecording, type Recording } from "./recorder";

type Options = {
  onText: (transcript: string) => void;
  about?: "job"; // they are describing a job, not answering a question
  maxSeconds?: number;
};

/** Speaking instead of typing: records, turns it into text, and says what went wrong. Used by every box with a microphone. */
export function useVoice({ onText, about, maxSeconds = MAX_SECONDS }: Options) {
  const [state, setState] = useState<"idle" | "starting" | "recording" | "writing">("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const hasMic = useSyncExternalStore(() => () => {}, canRecord, () => false);
  const recording = useRef<Recording | null>(null);
  const wanted = useRef(false); // false again if they leave while the browser is still asking for the microphone
  const give = useRef(onText);
  useEffect(() => {
    give.current = onText;
  }, [onText]);

  /** Stops listening and throws the recording away. */
  const cancel = useCallback(() => {
    wanted.current = false;
    if (recording.current) setState("idle");
    recording.current?.cancel();
    recording.current = null;
  }, []);

  // Never keep listening after the box is gone.
  useEffect(() => cancel, [cancel]);

  const level = useCallback(() => recording.current?.level() ?? 0, []);

  async function record() {
    setError("");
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

  async function finish() {
    const done = recording.current;
    if (!done) return;
    recording.current = null;
    setState("writing");
    try {
      const body = new FormData();
      body.set("audio", await done.finish());
      if (about) body.set("about", about);
      const { transcript } = await post<{ transcript: string }>("/api/transcribe", { body });
      if (transcript) give.current(transcript);
      else setError("We didn't hear anything. Check your microphone and try again, or type instead.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setState("idle");
    }
  }

  return { state, seconds, maxSeconds, error, hasMic, record, finish, cancel, level };
}

type Voice = ReturnType<typeof useVoice>;

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** "0:12 of 2:00" */
export const timeLeft = ({ seconds, maxSeconds }: Voice) => `${clock(seconds)} of ${clock(maxSeconds)}`;
