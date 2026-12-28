import { describe, expect, it } from "vitest";
import { nextUp, sortBoard, type Departure } from "./departures";

const now = Date.parse("2027-01-01T00:00:00Z");
const brief = (id: string, more: Partial<Departure> = {}): Departure => ({
  id, company: id, created_at: "2026-12-20T00:00:00Z", score: null, questions: [], interview_at: null, status: "preparing", ready: [], ...more,
});
const ids = (list: Departure[]) => list.map((d) => d.id);

const board = sortBoard(
  [
    brief("next week", { interview_at: "2027-01-08T00:00:00Z" }),
    brief("old"),
    brief("tomorrow", { interview_at: "2027-01-02T00:00:00Z" }),
    brief("last month", { interview_at: "2026-12-01T00:00:00Z" }),
    brief("new", { created_at: "2026-12-30T00:00:00Z" }),
    brief("yesterday", { interview_at: "2026-12-31T00:00:00Z", status: "offer" }),
    brief("called off", { interview_at: "2027-01-03T00:00:00Z", status: "closed" }),
  ],
  now,
);

describe("the departures board", () => {
  it("puts the next interview first, then briefs without a date, then what is over", () => {
    expect(ids(board.upcoming)).toEqual(["tomorrow", "next week"]);
    expect(ids(board.undated)).toEqual(["new", "old"]);
    expect(ids(board.past)).toEqual(["called off", "yesterday", "last month"]);
  });

  it("shows three on the New brief page, and never one that is over", () => {
    expect(ids(nextUp(board))).toEqual(["tomorrow", "next week", "new"]);
    expect(nextUp({ upcoming: [], undated: [], past: board.past })).toEqual([]);
  });

  it("works before the interview columns exist", () => {
    const bare = { id: "a", company: "A", created_at: "2026-12-20T00:00:00Z", score: 7, questions: [] };
    expect(ids(sortBoard([bare], now).undated)).toEqual(["a"]);
  });
});
