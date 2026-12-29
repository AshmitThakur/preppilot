import { useEffect, useSyncExternalStore } from "react";
import { post } from "./post";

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

/*
 * Ticks are saved in the person's account, so a phone and a laptop show the same ones. A tick is first written to
 * this browser and removed again once the account has it. So whatever is still in the browser hasn't been saved yet:
 * it wins over the account's copy, and is sent again the next time the brief is opened.
 */

// The newest ticks since the page loaded, also for briefs without an id and browsers that don't allow saving.
const memory = new Map<string, string>();
const sending = new Map<string, Promise<void>>();
const sent = new Map<string, string>(); // the ticks the account has, as far as this tab knows

function inBrowser(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

const read = (key: string) => inBrowser(key) ?? memory.get(key) ?? null;

function subscribe(onChange: () => void) {
  // The same brief open in another tab.
  function onStorage(e: StorageEvent) {
    if (e.key?.startsWith("ready:") && e.newValue) {
      memory.set(e.key, e.newValue);
      sent.delete(e.key); // the other tab saves these, so the account no longer has ours
    }
    onChange();
  }
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Saves the newest ticks to the account. One at a time, so an older list can't arrive last and win. */
function send(briefId: string, key: string, questionCount: number) {
  const job = (sending.get(key) ?? Promise.resolve()).then(async () => {
    const saving = read(key);
    if (saving === null || saving === sent.get(key)) return;
    try {
      await post("/api/plan", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dossierId: briefId, ready: parseReady(saving, questionCount) }),
      });
      sent.set(key, saving);
      if (!memory.has(key)) memory.set(key, saving);
      if (inBrowser(key) === saving) localStorage.removeItem(key);
    } catch {
      // Still in this browser, and sent again next time. It may have arrived, so we don't know what the account has.
      sent.delete(key);
    }
  });
  sending.set(key, job);
}

/** Which questions are ticked "Ready". `account` is what was saved in the account when the page loaded. */
export function useReady(briefId: string | null, questions: string[], account: number[] = []) {
  // A brief that isn't saved has no id to remember it by, so its ticks last until the page is closed.
  const key = briefId ? `ready:${briefId}` : `unsaved:${questions[0]}`;
  const saved = useSyncExternalStore(subscribe, () => read(key), () => null);
  const ready = parseReady(saved ?? JSON.stringify(account), questions.length);

  useEffect(() => {
    if (briefId && inBrowser(key) !== null) send(briefId, key, questions.length);
  }, [briefId, key, questions.length]);

  function setReady(index: number, isReady: boolean) {
    const next = JSON.stringify(isReady ? [...ready, index] : ready.filter((n) => n !== index));
    memory.set(key, next);
    if (briefId) {
      try {
        localStorage.setItem(key, next);
      } catch {
        // Not kept in the browser, but it is still sent to the account.
      }
      send(briefId, key, questions.length);
    }
    window.dispatchEvent(new Event(EVENT));
  }

  return { ready, setReady };
}
