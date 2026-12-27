import { describe, expect, it } from "vitest";
import { inResume, requirementsProblem, scoreMatch, type Requirement } from "./match";

const resume = "Built an expense tracker in React,  used by 40 students. Designed the Postgres tables. C# and C++ coursework.";
const react: Requirement = { requirement: "React", proof: "Built an expense tracker in React", status: "met", gap: "" };
const node: Requirement = { requirement: "Node", proof: "", status: "missing", gap: "No Node shown" };
const sql: Requirement = { requirement: "SQL", proof: "Designed the Postgres tables", status: "partly", gap: "No big queries shown" };

describe("inResume", () => {
  it("finds copied text, whatever the spacing, capitals and punctuation", () => {
    expect(inResume("built an expense tracker in REACT, used by 40 students!", resume)).toBe(true);
    expect(inResume("C++", resume)).toBe(true);
  });

  it("rejects text that isn't there, and empty text", () => {
    expect(inResume("Led a team of ten engineers at Google", resume)).toBe(false);
    expect(inResume("", resume)).toBe(false);
  });
});

describe("requirementsProblem", () => {
  it("accepts proof that is really in the resume", () => {
    expect(requirementsProblem([react, sql, node], resume)).toBeNull();
  });

  it.each([
    ["made-up proof", { ...react, proof: "Shipped apps to millions of people worldwide" }, "isn't in the resume"],
    ["met with no proof", { ...react, proof: "" }, "isn't in the resume"],
    ["missing, but with real proof", { ...react, status: "missing" as const, gap: "No React" }, "marked missing, but has proof"],
    ["a gap with no words", { ...node, gap: " " }, "say what the gap is"],
  ])("explains %s", (_name, requirement, message) => {
    expect(requirementsProblem([requirement], resume)).toContain(message);
  });
});

describe("scoreMatch", () => {
  it("gives 1 for met, half for partly and 0 for missing, out of 10", () => {
    expect(scoreMatch([react, react, react, react]).score).toBe(10);
    expect(scoreMatch([react, sql, node]).score).toBe(5);
    expect(scoreMatch([node, node, node]).score).toBe(0);
  });

  it("lists only real gaps, with the missing ones first", () => {
    expect(scoreMatch([sql, { ...react, gap: "Contradicts itself" }, node]).gaps).toEqual(["No Node shown", "No big queries shown"]);
  });

  it("doesn't show proof for something that is missing", () => {
    expect(scoreMatch([{ ...node, proof: "Nothing found" }]).requirements?.[0].proof).toBe("");
  });
});
