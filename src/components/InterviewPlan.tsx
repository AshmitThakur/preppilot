"use client";

import { useState } from "react";
import { interviewFile } from "@/lib/calendar";
import { DATE_LIMITS, formatDateTime, fromDateBox, INTERVIEW_STATUSES, STATUS_NAME, toDateBox, type InterviewStatus, type Plan } from "@/lib/interview";
import { post } from "@/lib/post";
import { saveFile } from "@/lib/save-file";
import { Countdown } from "./Countdown";

type Props = { id: string; company: string; jobTitle?: string | null; saved?: Plan | null };

/** Under the boarding pass: when the interview is, and how it's going. Both are optional. */
export function InterviewPlan({ id, company, jobTitle, saved }: Props) {
  const [at, setAt] = useState(saved?.interviewAt ?? null);
  const [status, setStatus] = useState<InterviewStatus>(saved?.status ?? "preparing");
  const [box, setBox] = useState(at ? toDateBox(at) : "");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** Saves one change, and says whether it worked. */
  async function save(change: { interviewAt?: string | null; status?: InterviewStatus }) {
    setBusy(true);
    setError("");
    try {
      await post("/api/plan", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dossierId: id, ...change }),
      });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveDate(interviewAt: string | null) {
    if (!(await save({ interviewAt }))) return;
    setAt(interviewAt);
    setBox(interviewAt ? toDateBox(interviewAt) : "");
    setEditing(false);
  }

  function cancelEditing() {
    setBox(at ? toDateBox(at) : "");
    setError("");
    setEditing(false);
  }

  async function changeStatus(next: InterviewStatus) {
    const before = status;
    setStatus(next);
    if (!(await save({ status: next }))) setStatus(before);
  }

  function addToCalendar() {
    if (!at) return;
    const file = interviewFile({ id, company, jobTitle, at, link: `${location.origin}/dossier/${id}` });
    saveFile(new Blob([file], { type: "text/calendar" }), `Interview-${company.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")}.ics`);
  }

  return (
    <section aria-labelledby="plan-title" className="no-print mt-6 rounded-lg border border-rule bg-sheet px-4 py-4 sm:px-5">
      <h2 id="plan-title" className="sr-only">Your interview</h2>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        {at && !editing ? (
          <div className="min-w-0">
            <p className="font-mono text-sm text-muted">Interview</p>
            <p className="mt-0.5 text-lg font-semibold">
              {formatDateTime(at)}{" "}
              <span className="ml-3 font-mono text-sm font-normal">
                <Countdown at={at} past="This date has passed" />
              </span>
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button onClick={addToCalendar} className="btn-plain text-sm">Add to calendar</button>
              <button onClick={() => setEditing(true)} className="btn-plain text-sm">Change date</button>
            </div>
          </div>
        ) : (
          <form
            className="min-w-0"
            onSubmit={(e) => {
              e.preventDefault();
              const picked = fromDateBox(box);
              if (picked) saveDate(picked);
            }}
          >
            <label htmlFor="interview-at" className="block font-semibold">
              Interview date and time <span className="font-normal text-muted">(optional, Indian time)</span>
            </label>
            <div className="mt-1.5 flex flex-wrap gap-3">
              <input
                id="interview-at"
                type="datetime-local"
                {...DATE_LIMITS}
                required
                value={box}
                onChange={(e) => setBox(e.target.value)}
                className="field w-auto max-w-full"
              />
              <button disabled={busy} className="btn-plain text-sm">{busy ? "Saving..." : "Save date"}</button>
              {editing ? (
                <>
                  <button type="button" disabled={busy} onClick={() => saveDate(null)} className="btn-plain text-sm">Remove date</button>
                  <button type="button" disabled={busy} onClick={cancelEditing} className="btn-plain text-sm">Cancel</button>
                </>
              ) : null}
            </div>
          </form>
        )}

        <div>
          <label htmlFor="interview-status" className="block font-mono text-sm text-muted">Status</label>
          <select
            id="interview-status"
            value={status}
            disabled={busy}
            onChange={(e) => changeStatus(e.target.value as InterviewStatus)}
            className="field mt-1 w-auto"
          >
            {INTERVIEW_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_NAME[s]}</option>
            ))}
          </select>
        </div>
      </div>
      {error ? <p role="alert" className="problem mt-4">{error}</p> : null}
    </section>
  );
}
