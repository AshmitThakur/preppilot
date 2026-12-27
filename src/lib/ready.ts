import { useSyncExternalStore } from "react";

const EVENT = "ready-changed";

/** Turns the saved text back into question numbers. Anything unexpected counts as nothing ticked. */
export function parseReady(saved: string | null, questionCount: number): number[] {
  try {
    const list: unknown = JSON.parse(saved ?? "[]");
    if (!Array.isArray(list)) return [];
    return [...new Set(list)].filter((n) => Number.isInteger(n) && n >= 0 && n < questionCount);
  } catch {
    return [];
  }
}

// What was ticked since the page loaded, for briefs without an id and browsers that don't allow saving.
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange); // the same brief open in another tab
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Which questions are ticked "Ready". Kept in this browser only, never sent to the server. */
export function useReady(briefId: string | null, questions: string[]) {
  // A brief that isn't saved has no id to remember it by, so its ticks last until the page is closed.
  const key = briefId ? `ready:${briefId}` : `unsaved:${questions[0]}`;
  const saved = useSyncExternalStore(subscribe, () => read(key), () => null);
  const ready = parseReady(saved, questions.length);

  function setReady(index: number, isReady: boolean) {
    const next = JSON.stringify(isReady ? [...ready, index] : ready.filter((n) => n !== index));
    memory.set(key, next);
    try {
      if (briefId) localStorage.setItem(key, next);
    } catch {
      // Not saved, but the tick still shows until the page is closed.
    }
    window.dispatchEvent(new Event(EVENT));
  }

  return { ready, setReady };
}
