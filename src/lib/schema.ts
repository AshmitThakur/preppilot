import { z } from "zod";
import { MAX_QUESTIONS, MIN_QUESTIONS, QUESTION_KINDS, questionsProblem } from "./questions";

/** The shape the AI must answer in. `generate.ts` turns it into the Dossier that gets saved. */
const BriefSchema = z.object({
  company: z.object({
    summary: z.string().min(1).describe("What the company does, in 2-3 plain sentences"),
    customers: z.string().min(1).describe("Who pays the company, in one sentence"),
    stage: z.string().min(1).describe("Size and stage, e.g. 'Series B, ~400 employees', or 'Not found in research'"),
  }),
  news: z
    .array(
      z.object({
        headline: z.string().min(1).describe("One-line summary of the news item"),
        source: z.number().int().min(1).describe("Number of the research source it came from"),
      }),
    )
    .max(5),
  role: z.string().min(1).describe("What the job actually involves day to day, 3-4 sentences"),
  questions: z
    .array(
      z.object({
        kind: z
          .enum(QUESTION_KINDS)
          .describe("role: a skill the job needs. resume: something on the resume. behaviour: a past situation. case: a small problem to talk through"),
        question: z.string().min(1).describe("What the interviewer says to the candidate, under 30 words"),
      }),
    )
    .min(MIN_QUESTIONS)
    .max(MAX_QUESTIONS)
    .describe("Asked BY the interviewer, most likely first"),
  match: z
    .object({
      score: z.number().min(0).max(10),
      strengths: z.array(z.string().min(1)).max(3),
      gaps: z.array(z.string().min(1)).max(3),
    })
    .nullable()
    .describe("Resume vs job description. null when no resume was given"),
  askThem: z.array(z.string().min(1)).min(3).max(5).describe("Asked by the candidate, to the interviewer"),
});

export type AiBrief = z.infer<typeof BriefSchema>;

/** The AI's answer is checked against this. Anything that doesn't match is retried or handed to the next model. */
export function briefSchema(hasResume: boolean): z.ZodType<AiBrief> {
  return BriefSchema.superRefine((brief, ctx) => {
    const problem = questionsProblem(brief.questions, hasResume);
    if (problem) ctx.addIssue({ code: "custom", path: ["questions"], message: problem });
  });
}

/** A finished brief, as it is saved and shown. */
export type Dossier = Omit<AiBrief, "questions"> & { questions: string[] };

/** The feedback on one practice answer. */
export const FeedbackSchema = z.object({
  good: z.array(z.string().min(1)).max(3).describe("What the answer did well. Empty if nothing"),
  missing: z.array(z.string().min(1)).max(3).describe("What a strong answer would add or fix. Empty if nothing"),
  tip: z.string().min(1).describe("The one change that would help most, in one sentence"),
});

export type Feedback = z.infer<typeof FeedbackSchema>;

/** JSON Schema version of a Zod schema, sent to the model so it knows the exact shape to return. */
export function toJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const jsonSchema: Record<string, unknown> = { ...z.toJSONSchema(schema) };
  delete jsonSchema.$schema; // models don't need the "$schema" URL
  return jsonSchema;
}

/** What the browser sends to /api/dossier. */
export const DossierRequestSchema = z.object({
  company: z
    .string("Enter the company name.")
    .trim()
    .min(2, "Enter the company name.")
    .max(120, "Keep the company name under 120 characters."),
  jobDescription: z
    .string("Paste the job description.")
    .trim()
    .min(80, "Paste at least a few lines of the job description.")
    .max(20000, "That job description is too long. Keep it under 20,000 characters."),
});

/** What the browser sends to /api/practice. The question itself is read from the saved brief. */
export const PracticeRequestSchema = z.object({
  dossierId: z.uuid(),
  questionIndex: z.number().int().min(0),
  answer: z.string().trim().min(20, "Write at least a sentence or two.").max(4000, "Keep it under 4,000 characters."),
});
