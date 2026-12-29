import { z } from "zod";
import {
  MAX_REQUIREMENTS,
  MIN_REQUIREMENTS,
  REQUIREMENT_KINDS,
  requirementsProblem,
  STATUSES,
  type Match,
} from "./match";
import { CompanySchema, type Company, type OldCompany } from "./company";
import { INTERVIEW_STATUSES } from "./interview";
import { MAX_QUESTIONS, MIN_QUESTIONS, QUESTION_KINDS, questionsProblem } from "./questions";

/** The shape the AI must answer in. `generate.ts` turns it into the Dossier that gets saved. */
const BriefSchema = z.object({
  company: CompanySchema,
  news: z
    .array(
      z.object({
        headline: z.string().min(1).describe("One-line summary of the news item"),
        source: z.number().int().min(1).describe("Number of the research source it came from"),
      }),
    )
    .max(5),
  role: z.string().min(1).describe("What the job actually involves day to day, 3-4 sentences"),
  eligibility: z
    .array(z.string().min(1))
    .max(6)
    .describe("Who can apply: year, degree, branch, marks, location, dates. A few words each, copied from the job description. Empty if it doesn't say"),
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
  askThem: z.array(z.string().min(1)).min(3).max(5).describe("Asked by the candidate, to the interviewer"),
});

/** With a resume, the AI also has to go through the job's main duties and requirements one by one. */
const requirementsOf = (min: number) =>
  z
    .array(
      z.object({
        kind: z.enum(REQUIREMENT_KINDS).describe("duty: something the person will do in this job. skill: something the company looks for"),
        requirement: z.string().min(1).describe("One main duty or skill, in a few words"),
        proof: z.string().describe("The best proof, copied word for word from the resume, under 20 words. Empty if there is none"),
        status: z.enum(STATUSES).describe("met: the proof shows them doing it. partly: only listed as a skill, or related but not all of it. missing: nothing in the resume"),
        gap: z.string().describe("What the resume doesn't show, under 10 words. Empty when met"),
      }),
    )
    .min(min)
    .max(MAX_REQUIREMENTS)
    .describe("Most important first");

const BriefWithResumeSchema = BriefSchema.extend({
  requirements: requirementsOf(MIN_REQUIREMENTS),
  weakest: z
    .object({
      requirement: z.string().min(1).describe("The requirement above with the thinnest proof, in the same words"),
      prepare: z.string().min(1).describe("What to have ready in case they push on it, one sentence under 20 words"),
    })
    .describe("Needed even when everything is met"),
});

/** A few words about a job may name only one requirement, or none. Asking for six would make the AI invent them. */
const ShortBriefWithResumeSchema = BriefWithResumeSchema.extend({
  requirements: requirementsOf(0),
  weakest: z.object({ requirement: z.string(), prepare: z.string() }).describe("The requirement above with the thinnest proof, and what to prepare. Empty if there are no requirements"),
});

export type AiBrief = z.infer<typeof BriefSchema> & Partial<z.infer<typeof BriefWithResumeSchema>>;

/** The AI's answer is checked against this. Anything that doesn't match is retried or handed to the next model. */
export function briefSchema(resumeText: string | null, short = false): z.ZodType<AiBrief> {
  const withResume = short ? ShortBriefWithResumeSchema : BriefWithResumeSchema;
  const shape: z.ZodType<AiBrief> = resumeText === null ? BriefSchema : withResume;
  return shape.superRefine((brief, ctx) => {
    const problems = {
      questions: questionsProblem(brief.questions, resumeText !== null),
      requirements: requirementsProblem(brief.requirements ?? [], resumeText ?? "", short ? 0 : undefined),
    };
    for (const [path, message] of Object.entries(problems)) {
      if (message) ctx.addIssue({ code: "custom", path: [path], message });
    }
  });
}

/** A finished brief, as it is saved and shown. */
export type Dossier = Omit<AiBrief, "company" | "questions" | "requirements" | "weakest" | "eligibility"> & {
  company: Company | OldCompany; // older briefs have facts without sources
  questions: string[];
  match: Match | null;
  eligibility?: string[]; // older briefs don't have it
  short?: boolean; // made from a few words about the job, so everything about it is a rough guide
};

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
    .overwrite((text) => text.replace(/\r\n/g, "\n")) // a form sends every new line as two characters
    .trim()
    .max(20000, "That job description is too long. Keep it under 20,000 characters."),
  // True when they told us about the job instead of pasting a post. Then the role alone is enough.
  described: z.boolean().default(false),
}).refine((r) => r.jobDescription.length >= (r.described ? 10 : 80), {
  path: ["jobDescription"],
  error: (issue) => ((issue.input as { described?: boolean }).described ? "Say what the job is called." : "Paste at least a few lines of the job description."),
});

/** What the browser sends to /api/practice. The question itself is read from the saved brief. */
export const PracticeRequestSchema = z.object({
  dossierId: z.uuid(),
  questionIndex: z.number().int().min(0),
  answer: z.string().trim().min(20, "Write at least a sentence or two.").max(4000, "Keep it under 4,000 characters."),
});

/** What the browser sends to /api/plan. Only what changed is sent, and the rest is left alone. */
export const PlanRequestSchema = z.object({
  dossierId: z.uuid(),
  interviewAt: z.iso.datetime("Pick a date and a time.").nullable().optional(),
  status: z.enum(INTERVIEW_STATUSES).optional(),
  ready: z.array(z.number().int().min(0).max(MAX_QUESTIONS - 1)).max(MAX_QUESTIONS).optional(),
});

/** What the browser sends to /api/updates. */
export const UpdatesRequestSchema = z.object({ dossierId: z.uuid() });
