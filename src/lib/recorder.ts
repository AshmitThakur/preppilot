export type Recording = {
  finish: () => Promise<Blob>; // stops, and gives the recording
  cancel: () => void; // stops, and throws it away
  level: () => number; // how loud it is right now, from 0 to 1, for the moving bars
};

/** Measures how loud the microphone is. Recording doesn't need it, so if it doesn't work the bars just stay flat. */
function startMeter(mic: MediaStream) {
  try {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(mic).connect(analyser);
    context.resume().catch(() => {});
    const wave = new Float32Array(analyser.fftSize);
    return {
      level() {
        analyser.getFloatTimeDomainData(wave);
        const loudness = Math.sqrt(wave.reduce((sum, x) => sum + x * x, 0) / wave.length);
        return Math.min(1, loudness ** 0.6 * 2.2); // speech is mostly quiet, so small sounds are drawn bigger
      },
      stop: () => void context.close().catch(() => {}),
    };
  } catch {
    return { level: () => 0, stop() {} };
  }
}

/**
 * Asks for the microphone and starts recording. The sound stays in this page's memory until it is sent.
 * `onSecond` gets the seconds so far, and `onFull` is called when `maxSeconds` are up.
 */
export async function startRecording(onSecond: (seconds: number) => void, onFull: () => void, maxSeconds: number): Promise<Recording> {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
  const meter = startMeter(mic);
  let timer: ReturnType<typeof setInterval> | undefined;
  const release = () => {
    clearInterval(timer);
    meter.stop();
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
      const seconds = Math.min(Math.floor((Date.now() - started) / 1000), maxSeconds);
      onSecond(seconds);
      if (seconds >= maxSeconds) onFull();
    }, 250);

    return {
      cancel: stop,
      level: meter.level,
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
  if (name === "NotAllowedError") return "Your browser blocked the microphone. Allow it for this site and try again, or type instead.";
  if (name === "NotFoundError") return "We couldn't find a microphone. Plug one in, or type instead.";
  return "The microphone didn't start. Another app may be using it. You can type instead.";
}
