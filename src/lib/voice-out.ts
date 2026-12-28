import { useSyncExternalStore } from "react";

/** The browser's own voice, which reads the interviewer's questions aloud. It works without us sending the text anywhere. */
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

export const useMuted = () => useSyncExternalStore(onMuteChange, isMuted, () => false);

export function setMuted(muted: boolean) {
  mutedNow = muted;
  try {
    localStorage.setItem(MUTE, muted ? "yes" : "no");
  } catch {
    // Remembered until the page is closed.
  }
  if (muted) hush();
  window.dispatchEvent(new Event(CHANGED));
}

export function say(text: string) {
  if (!("speechSynthesis" in window) || isMuted()) return;
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-IN";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
}

export const hush = () => window.speechSynthesis?.cancel();

/** iPhones only let a page talk if it first did so in reply to a tap. This says nothing, but counts. */
export function unlockVoice() {
  window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
}
