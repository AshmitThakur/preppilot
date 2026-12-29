"use client";

import { useState } from "react";
import { formatDate } from "@/lib/date";
import type { NewsUpdate, Plan } from "@/lib/interview";
import { post } from "@/lib/post";
import { Timeline } from "./Timeline";

type Reply = { updates: NewsUpdate[]; found: number; checkedAt: string };

/** Under the news: looks for stories that came out after the brief was made. */
export function NewsUpdates({ id, saved }: { id: string; saved?: Plan | null }) {
  const [updates, setUpdates] = useState(saved?.updates ?? []);
  const [checkedAt, setCheckedAt] = useState(saved?.checkedAt ?? null);
  const [found, setFound] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const day = (date: string) => formatDate(new Date(date), "short");

  async function check() {
    setBusy(true);
    setError("");
    setFound(null);
    try {
      const reply = await post<Reply>("/api/updates", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dossierId: id }),
      });
      setUpdates(reply.updates);
      setCheckedAt(reply.checkedAt);
      setFound(reply.found);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="no-print space-y-3 pt-3">
      {updates.length ? (
        <div>
          <h3 className="font-semibold">New since you made this brief</h3>
          <div className="mt-2">
            <Timeline
              stories={updates.map((u) => ({
                key: u.url,
                date: u.date,
                text: <a href={u.url} target="_blank" rel="noreferrer" className="text-link">{u.title}</a>,
              }))}
            />
          </div>
          <p className="mt-2 text-sm text-muted">
            These come straight from a news search. Check they&apos;re about the right company.
          </p>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={check} disabled={busy} className="btn-plain shrink-0 text-sm">
          {busy ? "Checking..." : "Check for updates"}
        </button>
        <p role="status" className="text-sm text-muted">
          {found !== null
            ? found
              ? `${found} new ${found === 1 ? "story" : "stories"}.`
              : "Nothing new found."
            : checkedAt
              ? `Last checked ${day(checkedAt)}.`
              : ""}
        </p>
      </div>
      {error ? <p role="alert" className="problem">{error}</p> : null}
    </div>
  );
}
