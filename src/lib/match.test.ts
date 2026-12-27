import { describe, expect, it } from "vitest";
import { comesFrom, isOnlyListed, requirementsProblem, scoreMatch, type AiRequirement } from "./match";

const resume = "Built an expense tracker in React,  used by 40 students. Designed the Postgres tables. C# and C++ coursework.";
const react: AiRequirement = { kind: "skill", requirement: "React", proof: "Built an expense tracker in React", status: "met", gap: "" };
const node: AiRequirement = { kind: "skill", requirement: "Node", proof: "", status: "missing", gap: "No Node shown" };
const sql: AiRequirement = { kind: "skill", requirement: "SQL", proof: "Designed the Postgres tables", status: "partly", gap: "No big queries shown" };
const duty: AiRequirement = { ...react, kind: "duty" };

describe("comesFrom", () => {
  it("finds copied text, whatever the spacing, capitals and punctuation", () => {
    expect(comesFrom("built an expense tracker in REACT, used by 40 students!", resume)).toBe(true);
    expect(comesFrom("C++", resume)).toBe(true);
  });

  it("rejects text that isn't there, and empty text", () => {
    expect(comesFrom("Led a team of ten engineers at Google", resume)).toBe(false);
    expect(comesFrom("", resume)).toBe(false);
  });
});

describe("requirementsProblem", () => {
  it("accepts proof that is really in the resume", () => {
    expect(requirementsProblem([duty, duty, react, sql, node], resume)).toBeNull();
  });

  it.each([
    ["made-up proof", { ...react, proof: "Shipped apps to millions of people worldwide" }, "isn't in the resume"],
    ["met with no proof", { ...react, proof: "" }, "isn't in the resume"],
    ["missing, but with real proof", { ...react, status: "missing" as const, gap: "No React" }, "marked missing, but has proof"],
    ["a gap with no words", { ...node, gap: " " }, "say what the gap is"],
  ])("explains %s", (_name, requirement, message) => {
    expect(requirementsProblem([duty, duty, requirement], resume)).toContain(message);
  });
});

describe("which requirements are allowed", () => {
  it("needs at least two of the job's main duties", () => {
    expect(requirementsProblem([duty, react, sql, node], resume)).toContain("Only 1 requirements are of kind duty");
  });

  it.each(["2027 graduates", "B.Tech in CS or IT", "Final-year student", "CGPA above 7", "Based in Bengaluru"])(
    "keeps eligibility out of the score: %s",
    (requirement) => {
      expect(requirementsProblem([duty, duty, { ...react, requirement }], resume)).toContain("who can apply");
    },
  );
});

describe("isOnlyListed", () => {
  it.each(["React", "Skills: Python, React, SQL", "HTML/CSS", "Python (Advanced)", "Good knowledge of React and Node", "Experienced in Java and Spring", "Distributed systems coursework", "Embedded systems"])(
    "spots a skill that is only named: %s",
    (proof) => expect(isOnlyListed(proof)).toBe(true),
  );

  it.each(["Built a React app", "Wrote 60 tests with Vitest", "Skills used: designed the Postgres tables", "Small Node API for a college project", "Led a team of 4", "Fixed 12 bugs reported by users"])(
    "accepts something they did: %s",
    (proof) => expect(isOnlyListed(proof)).toBe(false),
  );
});

describe("a resume that meets everything", () => {
  const weakest = { requirement: "React", prepare: "Explain how you managed state." };
  const six = [duty, duty, react, react, react, react];

  it("can still score 10, and keeps the weakest requirement to prepare for", () => {
    expect(scoreMatch(six, weakest)).toMatchObject({ score: 10, gaps: [], weakest });
  });

  it("doesn't score 10 when the skills are only listed", () => {
    const listed = six.map((r, i) => (i < 3 ? r : { ...r, proof: "React, Node, SQL" }));
    const match = scoreMatch(listed, weakest);
    expect(match.score).toBe(6);
    expect(match.gaps[0]).toBe("React is listed, with no example of using it");
  });

  it("only points out the weakest one when there are no gaps", () => {
    expect(scoreMatch([...six, node], weakest)).not.toHaveProperty("weakest");
  });
});

describe("scoreMatch", () => {
  it("gives 1 for met, half for partly and 0 for missing, out of 10", () => {
    expect(scoreMatch([react, react, react, react]).score).toBe(10);
    expect(scoreMatch([react, sql, node]).score).toBe(5);
    expect(scoreMatch([node, node, node]).score).toBe(0);
  });

  it("doesn't let a long list of skills beat somebody who did the work", () => {
    const listed = scoreMatch(["SQL", "Java basics", "C, C++, Java", "hard working"].map((proof) => ({ ...sql, proof })));
    expect(listed.score).toBeLessThan(scoreMatch([react, sql, node, node]).score);
  });

  it("lists only real gaps, with the missing ones first", () => {
    expect(scoreMatch([sql, { ...react, gap: "Contradicts itself" }, node]).gaps).toEqual(["No Node shown", "No big queries shown"]);
  });

  it("doesn't show proof for something that is missing", () => {
    expect(scoreMatch([{ ...node, proof: "Nothing found" }]).requirements?.[0].proof).toBe("");
  });
});
