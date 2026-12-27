"use client";

import { useEffect, useState } from "react";

/** Shown while a brief is made. The server doesn't report progress, so this only shows what is true: the time. */
export function Waiting({ company }: { company: string }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="wrap-anywhere max-w-2xl py-6 sm:py-12">
      <h1 className="headline text-4xl sm:text-6xl">Making your {company} brief</h1>
      <p aria-hidden className="headline mt-8 text-6xl tabular-nums sm:text-7xl">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </p>
      <p role="status" className="mt-6 text-xl leading-relaxed">
        {seconds < 60
          ? "Looking up the company, then writing and checking each section. This usually takes under a minute."
          : "This is taking longer than usual, probably because the AI is busy. It stops after about two minutes."}{" "}
        Keep this page open.
      </p>
      <p className="mt-8 border-t border-rule pt-4 text-muted">
        While you wait, say your answer out loud: why do you want to work at {company}?
      </p>
    </div>
  );
}
