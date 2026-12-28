import { describe, expect, it } from "vitest";
import { interviewFile } from "./calendar";
import { countdown, formatComingUp, formatDateTime, fromDateBox, toDateBox } from "./interview";
import { PlanRequestSchema } from "./schema";

describe("interview dates", () => {
  it("treats the date box as Indian time, and back again", () => {
    expect(fromDateBox("2027-01-02T15:30")).toBe("2027-01-02T10:00:00.000Z");
    expect(toDateBox("2027-01-02T10:00:00+00:00")).toBe("2027-01-02T15:30");
    expect(fromDateBox("")).toBeNull();
  });

  it("writes them out", () => {
    expect(formatDateTime("2027-01-02T10:00:00Z")).toBe("2 Jan 2027, 3:30 pm");
    expect(formatComingUp("2027-01-02T10:00:00Z")).toBe("Sat, 2 Jan, 3:30 pm");
  });

  it.each([
    ["2026-12-27T18:00", "2027-01-02T09:00", "in 6 days"],
    ["2026-12-27T23:00", "2026-12-28T09:00", "tomorrow"],
    ["2026-12-27T00:30", "2026-12-28T23:00", "tomorrow"],
    ["2026-12-27T09:00", "2026-12-27T12:30", "in 3 hours"],
    ["2026-12-27T09:00", "2026-12-27T10:00", "in 1 hour"],
    ["2026-12-27T09:00", "2026-12-27T09:20", "in 20 minutes"],
    ["2026-12-27T09:00", "2026-12-27T09:00", null],
    ["2026-12-27T09:00", "2026-12-20T09:00", null],
  ])("at %s, an interview at %s is %s", (now, at, expected) => {
    expect(countdown(fromDateBox(at)!, Date.parse(fromDateBox(now)!))).toBe(expected);
  });
});

describe("the calendar file", () => {
  const interview = { id: "abc", company: "Tata, Sons; Ltd", jobTitle: "Intern", at: "2027-01-02T10:00:00Z", link: "https://example.com/dossier/abc" };
  const file = interviewFile(interview, new Date("2026-12-27T00:00:00Z"));

  it("has the right time and both reminders", () => {
    expect(file).toContain("DTSTART:20270102T100000Z\r\nDTEND:20270102T110000Z");
    expect(file.match(/TRIGGER:.*/g)).toEqual(["TRIGGER:-P1D", "TRIGGER:-PT1H"]);
    expect(file).toContain("SUMMARY:Interview: Tata\\, Sons\\; Ltd");
    expect(file.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("can't be broken by an odd company name", () => {
    const odd = interviewFile({ ...interview, company: "Acme\r\nBEGIN:VALARM" });
    expect(odd.match(/^BEGIN:VALARM/gm)).toHaveLength(2);
  });

  it("keeps every line within 75 bytes, without cutting a letter in half", () => {
    const long = interviewFile({ ...interview, company: "आप टीम के साथ ".repeat(12) });
    for (const line of long.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(long.replace(/\r\n /g, "")).toContain("आप टीम के साथ ".repeat(12).trim());
  });
});

describe("what /api/plan accepts", () => {
  const dossierId = "00000000-0000-4000-8000-000000000100";
  it.each([
    [{ interviewAt: "2027-01-02T10:00:00.000Z" }, true],
    [{ interviewAt: null }, true],
    [{ interviewAt: "tomorrow" }, false],
    [{ status: "offer" }, true],
    [{ status: "won" }, false],
    [{ ready: [0, 3] }, true],
    [{ ready: [99] }, false],
  ])("%o", (change, ok) => expect(PlanRequestSchema.safeParse({ dossierId, ...change }).success).toBe(ok));
});
