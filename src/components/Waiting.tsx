"use client";

import { useEffect, useState } from "react";
import { FactBoard } from "./FactBoard";

/** Shown while a brief is made. The server doesn't report progress, so this only shows what is true: the time. */
export function Waiting({ company }: { company: string }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto max-w-4xl py-2 sm:py-8">
      <div className="wrap-anywhere flex items-baseline justify-between gap-6">
        <h1 className="headline min-w-0 text-3xl sm:text-5xl">Making your {company} brief</h1>
        <p aria-hidden className="shrink-0 font-mono">
          {seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`}
        </p>
      </div>
      <p role="status" className="mt-3 mb-6 max-w-2xl sm:text-lg">
        {seconds < 60
          ? "This usually takes under a minute."
          : "This is taking longer than usual, probably because the AI is busy. It stops after about two minutes."}{" "}
        Keep this page open.
      </p>
      <FactBoard />
    </div>
  );
}
