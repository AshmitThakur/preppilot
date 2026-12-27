/** Shared by the recorder in the browser and /api/transcribe. */
export const MAX_SECONDS = 120;
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // two minutes is well under this, even in an iPhone's format

/** What browsers record, and the name Gemini knows it by. iPhones make "audio/mp4", which Gemini lists as m4a. */
const TYPES: Record<string, string> = {
  "audio/webm": "audio/webm",
  "audio/ogg": "audio/ogg",
  "audio/mp4": "audio/m4a",
  "audio/x-m4a": "audio/m4a",
};

/** "audio/webm;codecs=opus" -> "audio/webm". Null for anything a browser wouldn't record. */
export const geminiAudioType = (type: string): string | null => TYPES[type.split(";")[0].trim().toLowerCase()] ?? null;
