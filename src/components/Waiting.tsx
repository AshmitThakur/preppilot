"use client";

import { useEffect, useState } from "react";
import { CompanyMark } from "./CompanyMark";
import { FactBoard } from "./FactBoard";
import { fitName, Pass, PassField } from "./Pass";
import { OnSign, Sign } from "./Sign";

/** Shown while a brief is made. The server doesn't report progress, so this only shows what is true: the time. */
export function Waiting({ company, site, role }: { company: string; site: string | null; role: string }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <Sign tuck className="pt-6 sm:pt-10">
        <h1 className="headline text-5xl sm:text-7xl">Making your brief</h1>
        <p role="status" className="mt-2 max-w-3xl text-lg">
          {seconds < 60
            ? "This usually takes under a minute."
            : "This is taking longer than usual, probably because the AI is busy. It stops after about two minutes."}{" "}
          Keep this page open.
        </p>
      </Sign>
      <OnSign>
        <Pass
          stub={
            <div aria-hidden className="flex items-baseline justify-between gap-4 md:block">
              <p className="font-mono text-sm text-muted">Time so far</p>
              <p className="headline text-4xl text-ink md:mt-1 md:text-6xl">
                {seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`}
              </p>
            </div>
          }
        >
          <div className="flex justify-between">
            <p className="font-mono text-sm text-muted">To</p>
            <CompanyMark company={company} site={site} className="pass-mark" />
          </div>
          <p className="pass-name headline" style={fitName(company)}>{company}</p>
          {role ? (
            <dl className="mt-4">
              <PassField name="Role">{role}</PassField>
            </dl>
          ) : null}
        </Pass>
        <div className="mt-6 mb-12">
          <FactBoard />
        </div>
      </OnSign>
    </>
  );
}
