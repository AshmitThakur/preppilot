"use client";

import { useSyncExternalStore } from "react";
import { countdown } from "@/lib/interview";

function everyMinute(onChange: () => void) {
  const timer = setInterval(onChange, 10_000);
  return () => clearInterval(timer);
}

/** "in 5 days", kept up to date while the page is open. Empty in the page the server sends, which can't know the time you read it. */
export function Countdown({ at, past = "" }: { at: string; past?: string }) {
  const minute = useSyncExternalStore(everyMinute, () => Math.floor(Date.now() / 60_000), () => null);
  if (minute === null) return null;
  return countdown(at, minute * 60_000) ?? past;
}
