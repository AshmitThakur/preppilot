import type { InterviewStatus } from "./interview";

/** One brief on the departures board. The last three are missing until 002_interview.sql has been run. */
export type Departure = {
  id: string;
  company: string;
  site?: string | null; // the company's own website, only when we're sure (see logo.ts)
  created_at: string;
  score: number | null;
  questions: string[];
  interview_at?: string | null;
  status?: InterviewStatus;
  ready?: number[];
};

export type Board = { upcoming: Departure[]; undated: Departure[]; past: Departure[] };

/** Sorts briefs for the board: the next interview first, then the ones without a date, then the ones that are over. */
export function sortBoard(briefs: Departure[], now: number): Board {
  const at = (d: Departure) => Date.parse(d.interview_at ?? d.created_at);
  const isOver = (d: Departure) => d.status === "closed" || (!!d.interview_at && at(d) < now);
  const open = briefs.filter((d) => !isOver(d));
  return {
    upcoming: open.filter((d) => d.interview_at).sort((a, b) => at(a) - at(b)),
    undated: open.filter((d) => !d.interview_at).sort((a, b) => at(b) - at(a)),
    past: briefs.filter(isOver).sort((a, b) => at(b) - at(a)),
  };
}

/** The few to show on the New brief page: what is coming up, then briefs that still need a date. */
export const nextUp = ({ upcoming, undated }: Board, count = 3) => [...upcoming, ...undated].slice(0, count);
