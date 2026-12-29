import { describe, expect, it } from "vitest";
import { briefSchema, DossierRequestSchema, FeedbackSchema, PracticeRequestSchema, toJsonSchema } from "./schema";
import { aiBrief, aiBriefNoResume, resumeText } from "./test-brief";

describe("briefSchema", () => {
  it("accepts a complete brief", () => {
    expect(briefSchema(resumeText).safeParse(aiBrief).success).toBe(true);
  });

  it("accepts a brief with no resume match and no news", () => {
    expect(briefSchema(null).safeParse({ ...aiBriefNoResume, news: [] }).success).toBe(true);
  });

  it.each([
    ["no role", { role: undefined }],
    ["an empty role", { role: "" }],
    ["too few questions", { questions: aiBrief.questions.slice(1) }],
    ["a bad mix of questions", { questions: aiBrief.questions.map((q) => ({ ...q, kind: "role" })) }],
    ["no requirements", { requirements: undefined }],
    ["fewer than 6 requirements", { requirements: aiBrief.requirements?.slice(1) }],
    ["proof that isn't in the resume", { requirements: aiBrief.requirements?.map((r) => ({ ...r, proof: "Ran a bank" })) }],
    ["a news source that isn't a whole number", { news: [{ headline: "News", source: 1.5 }] }],
  ])("rejects %s", (_name, change) => {
    expect(briefSchema(resumeText).safeParse({ ...aiBrief, ...change }).success).toBe(false);
  });
});

describe("toJsonSchema", () => {
  it("lists every section and leaves out the $schema link", () => {
    const json = toJsonSchema(briefSchema(resumeText));
    expect(json).not.toHaveProperty("$schema");
    expect(json.required).toEqual(["company", "news", "role", "eligibility", "questions", "askThem", "requirements", "weakest"]);
  });

  it("doesn't ask about requirements without a resume", () => {
    expect(toJsonSchema(briefSchema(null)).properties).not.toHaveProperty("requirements");
  });
});

describe("FeedbackSchema", () => {
  it("needs a tip, but the lists can be empty", () => {
    expect(FeedbackSchema.safeParse({ good: [], missing: [], tip: "Give an example." }).success).toBe(true);
    expect(FeedbackSchema.safeParse({ good: [], missing: [] }).success).toBe(false);
  });
});

describe("what the browser sends", () => {
  const jobDescription = "We are hiring an intern to build features, write tests and fix bugs reported by support.";

  it("trims the form fields", () => {
    expect(DossierRequestSchema.parse({ company: "  Acme  ", jobDescription }).company).toBe("Acme");
  });

  it("asks for a longer job description", () => {
    const result = DossierRequestSchema.safeParse({ company: "Acme", jobDescription: "Short" });
    expect(result.error?.issues[0].message).toBe("Paste at least a few lines of the job description.");
  });

  it("lets a short one through when they told us about the job, but not an empty one", () => {
    const told = (jobDescription: string) => DossierRequestSchema.safeParse({ company: "Acme", jobDescription, described: true });
    expect(told("Role: Data analyst\n- SQL").success).toBe(true);
    expect(told("Role: ").error?.issues[0].message).toBe("Say what the job is called.");
  });

  it("explains missing and overlong fields in plain words", () => {
    const messages = (value: unknown) => DossierRequestSchema.safeParse(value).error?.issues.map((i) => i.message);
    expect(messages({ company: null, jobDescription: null })).toEqual(["Enter the company name.", "Paste the job description."]);
    expect(messages({ company: "x".repeat(121), jobDescription: "x".repeat(20_001) })).toEqual([
      "Keep the company name under 120 characters.",
      "That job description is too long. Keep it under 20,000 characters.",
    ]);
  });

  it("counts a new line as one letter, though a form sends it as two", () => {
    const post = "Do SQL.\n".repeat(2500).trim(); // just under 20,000 the way it was typed
    expect(DossierRequestSchema.parse({ company: "Acme", jobDescription: post.replace(/\n/g, "\r\n") }).jobDescription).toBe(post);
  });

  it("checks a practice answer", () => {
    const request = { dossierId: "7f9c24e8-3b12-4fef-91e0-56a2d5a5a0a1", questionIndex: 0, answer: "I would check the logs first." };
    expect(PracticeRequestSchema.safeParse(request).success).toBe(true);
    expect(PracticeRequestSchema.safeParse({ ...request, answer: "idk" }).success).toBe(false);
    expect(PracticeRequestSchema.safeParse({ ...request, dossierId: "1" }).success).toBe(false);
    expect(PracticeRequestSchema.safeParse({ ...request, questionIndex: -1 }).success).toBe(false);
  });
});
