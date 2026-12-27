import { describe, expect, it } from "vitest";
import { findJobTitle } from "./job-title";

describe("findJobTitle", () => {
  it.each([
    ["Software Engineering Intern\n\nAbout us\nWe make apps.", "Software Engineering Intern"],
    ["About Acme\nWe make apps for shops.\nJob Title: Backend Developer (Node)\nLocation: Pune", "Backend Developer (Node)"],
    ["Position - Data Analyst\nYou will write SQL.", "Data Analyst"],
    ["We are hiring a software engineering intern to work on our dashboard.", "Software engineering intern"],
    ["Acme is looking for a Product Manager, based in Delhi.", "Product Manager"],
  ])("finds it in: %s", (text, title) => {
    expect(findJobTitle(text)).toBe(title);
  });

  it.each([
    ["no title at all", "We make apps for small shops. You will write code and tests every day."],
    ["a sentence that mentions a manager", "You will report to the engineering manager and work with two other people on the team."],
    ["a heading that isn't a job", "About us\nWe make apps for shops."],
    ["an empty text", ""],
  ])("returns null for %s", (_name, text) => {
    expect(findJobTitle(text)).toBeNull();
  });
});
