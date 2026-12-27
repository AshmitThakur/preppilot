import { describe, expect, it } from "vitest";
import { askedByCandidate, firstUnready, questionsProblem } from "./questions";
import { sampleResult } from "./sample";
import { templateDossier } from "./template";
import { aiBrief, aiBriefNoResume } from "./test-brief";

const good = aiBrief.questions;

describe("askedByCandidate", () => {
  it.each([
    "What does success look like in this role after three months?",
    "How does your team review code?",
    "What is the engineering team working on right now?",
    "What would I be working on in the first week?",
    "What are the next steps in the interview process?",
    "What do you enjoy most about working here?",
  ])("catches: %s", (question) => {
    expect(askedByCandidate(question)).toBe(true);
  });

  it.each([
    "Why do you want to join our team?",
    "How did your team split the work on that project?",
    "What is the role of an index in a database?",
    "What would success look like for this new feature?",
    "What does the browser do when you type a URL?",
    "Tell me about a time you helped someone on your team.",
    ...sampleResult.dossier.questions,
    ...templateDossier({ company: "Acme", jobDescription: "", sources: [] }).questions,
  ])("leaves alone: %s", (question) => {
    expect(askedByCandidate(question)).toBe(false);
  });
});

describe("questionsProblem", () => {
  it("accepts a good mix, with or without a resume", () => {
    expect(questionsProblem(good, true)).toBeNull();
    expect(questionsProblem(aiBriefNoResume.questions, false)).toBeNull();
  });

  it("quotes the questions that are the wrong way round", () => {
    const questions = [...good.slice(1), { kind: "role" as const, question: "How does your team review code?" }];
    expect(questionsProblem(questions, true)).toContain('"How does your team review code?"');
  });

  it("puts up with one wrong question when 8 good ones are left", () => {
    expect(questionsProblem([...good, { kind: "role", question: "How does your team review code?" }], true)).toBeNull();
  });

  it.each(["role", "resume", "behaviour", "case"] as const)("needs a %s question", (kind) => {
    const other = kind === "role" ? "behaviour" : "role";
    const questions = good.map((q) => (q.kind === kind ? { ...q, kind: other as typeof q.kind } : q));
    expect(questionsProblem(questions, true)).toContain(`kind ${kind}`);
  });

  it("allows only one case, and no resume questions without a resume", () => {
    expect(questionsProblem([...good, { kind: "case", question: "Another problem" }], true)).toContain("exactly one");
    expect(questionsProblem(good, false)).toContain("There is no resume");
  });
});

it.each([
  [[], 0],
  [[0, 1, 3], 2],
  [[1], 0],
  [[0, 1, 2, 3], 0], // all ticked, so start again
])("after ticking %j, practises question %i next", (ready, next) => expect(firstUnready(ready, 4)).toBe(next));
