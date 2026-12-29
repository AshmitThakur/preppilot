import { formatDate } from "./date";

export const INTERVIEW_STATUSES = ["preparing", "interviewed", "offer", "closed"] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];
export const STATUS_NAME: Record<InterviewStatus, string> = {
  preparing: "Preparing",
  interviewed: "Interviewed",
  offer: "Got an offer",
  closed: "Closed",
};

/** A news story found after the brief was made. */
export type NewsUpdate = { title: string; url: string; date: string };

/** Everything about a saved brief that can change later. `null` until 002_interview.sql has been run. */
export type Plan = {
  interviewAt: string | null;
  status: InterviewStatus;
  ready: number[];
  updates: NewsUpdate[];
  checkedAt: string | null;
};

export const PLAN_COLUMNS = "interview_at, status, ready, updates, checked_at";

/** What the database gives back when the columns or the permission from 002_interview.sql aren't there. */
export const isPlanMissing = (code?: string) => ["42703", "42501", "PGRST204"].includes(code ?? "");

const INDIA = "+05:30";
const INDIA_MS = 5.5 * 60 * 60 * 1000;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** The dates the box takes. Without a last one, it lets people type a year like 20277. */
export const DATE_LIMITS = { min: "2020-01-01T00:00", max: "2099-12-31T23:59" };

/** The date box gives "2027-01-02T15:30" with no time zone. Like every date here, it means Indian time. */
export function fromDateBox(value: string): string | null {
  const date = new Date(`${value}:00${INDIA}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** The other way round, to put a saved date back in the box. */
export const toDateBox = (iso: string) => new Date(Date.parse(iso) + INDIA_MS).toISOString().slice(0, 16);

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });

/** "2 Jan 2027, 3:30 pm" */
export const formatDateTime = (iso: string) => `${formatDate(new Date(iso), "short")}, ${formatTime(iso)}`;

/** "Sat, 2 Jan, 3:30 pm", for interviews that are coming up. The weekday helps more than the year. */
export function formatComingUp(iso: string): string {
  const day = new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return `${day}, ${formatTime(iso)}`;
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "in 5 days", "tomorrow", "in 3 hours", "in 20 minutes". Null once the interview has started. */
export function countdown(iso: string, now: number): string | null {
  const at = Date.parse(iso);
  const left = at - now;
  if (left <= 0) return null;
  // Counted in calendar days, so tomorrow morning is "tomorrow" even when it's only 10 hours away.
  const days = Math.floor((at + INDIA_MS) / DAY) - Math.floor((now + INDIA_MS) / DAY);
  if (days > 1) return `in ${days} days`;
  if (days === 1) return "tomorrow";
  if (left < 60 * MINUTE) return `in ${count(Math.ceil(left / MINUTE), "minute")}`;
  return `in ${count(Math.floor(left / (60 * MINUTE)), "hour")}`;
}
