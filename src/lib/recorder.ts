import { MAX_SECONDS } from "./audio";

export type Recording = {
  finish: () => Promise<Blob>; // stops, and gives the recording
  cancel: () => void; // stops, and throws it away
};

/**
 * Asks for the microphone and starts recording. The sound stays in this page's memory until it is sent.
 * `onSecond` gets the seconds so far, and `onFull` is called when the 2 minutes are up.
 */
export async function startRecording(onSecond: (seconds: number) => void, onFull: () => void): Promise<Recording> {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
  let timer: ReturnType<typeof setInterval> | undefined;
  const release = () => {
    clearInterval(timer);
    mic.getTracks().forEach((track) => track.stop()); // turns the browser's "recording" light off
  };

  try {
    const type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(mic, { mimeType: type, audioBitsPerSecond: 32_000 }); // plenty for speech
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    // It also stops by itself when the microphone is unplugged. What was said until then is kept.
    const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));
    const stop = () => {
      if (recorder.state !== "inactive") recorder.stop();
      release();
    };

    recorder.start();
    const started = Date.now();
    timer = setInterval(() => {
      const seconds = Math.min(Math.floor((Date.now() - started) / 1000), MAX_SECONDS);
      onSecond(seconds);
      if (seconds >= MAX_SECONDS) onFull();
    }, 250);

    return {
      cancel: stop,
      async finish() {
        stop();
        await stopped;
        return new Blob(parts, { type: recorder.mimeType });
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}

export const canRecord = () => typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

/** Why the microphone didn't start, in words the person can act on. */
export function micProblem(error: unknown): string {
  const name = (error as { name?: string } | null)?.name;
  if (name === "NotAllowedError") return "Your browser blocked the microphone. Allow it for this site and try again, or type your answer.";
  if (name === "NotFoundError") return "We couldn't find a microphone. Plug one in, or type your answer.";
  return "The microphone didn't start. Another app may be using it. You can type your answer instead.";
}
