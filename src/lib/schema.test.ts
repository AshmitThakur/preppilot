import { describe, expect, it } from "vitest";
import { DossierRequestSchema, DossierSchema, FeedbackSchema, PracticeRequestSchema, toJsonSchema } from "./schema";
import { sampleResult } from "./sample";

const dossier = sampleResult.dossier;

describe("DossierSchema", () => {
  it("accepts a complete brief", () => {
    expect(DossierSchema.safeParse(dossier).success).toBe(true);
  });

  it("accepts a brief with no resume match and no news", () => {
    expect(DossierSchema.safeParse({ ...dossier, match: null, news: [] }).success).toBe(true);
  });

  it.each([
    ["no role", { role: undefined }],
    ["an empty role", { role: "" }],
    ["too few questions", { questions: ["Only one?"] }],
    ["a score above 10", { match: { score: 11, strengths: [], gaps: [] } }],
    ["a news source that isn't a whole number", { news: [{ headline: "News", source: 1.5 }] }],
  ])("rejects %s", (_name, change) => {
    expect(DossierSchema.safeParse({ ...dossier, ...change }).success).toBe(false);
  });
});

describe("toJsonSchema", () => {
  it("lists every section and leaves out the $schema link", () => {
    const json = toJsonSchema(DossierSchema);
    expect(json).not.toHaveProperty("$schema");
    expect(json.required).toEqual(["company", "news", "role", "questions", "match", "askThem"]);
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

  it("explains missing and overlong fields in plain words", () => {
    const messages = (value: unknown) => DossierRequestSchema.safeParse(value).error?.issues.map((i) => i.message);
    expect(messages({ company: null, jobDescription: null })).toEqual(["Enter the company name.", "Paste the job description."]);
    expect(messages({ company: "x".repeat(121), jobDescription: "x".repeat(20_001) })).toEqual([
      "Keep the company name under 120 characters.",
      "That job description is too long. Keep it under 20,000 characters.",
    ]);
  });

  it("checks a practice answer", () => {
    const request = { dossierId: "7f9c24e8-3b12-4fef-91e0-56a2d5a5a0a1", questionIndex: 0, answer: "I would check the logs first." };
    expect(PracticeRequestSchema.safeParse(request).success).toBe(true);
    expect(PracticeRequestSchema.safeParse({ ...request, answer: "idk" }).success).toBe(false);
    expect(PracticeRequestSchema.safeParse({ ...request, dossierId: "1" }).success).toBe(false);
    expect(PracticeRequestSchema.safeParse({ ...request, questionIndex: -1 }).success).toBe(false);
  });
});
