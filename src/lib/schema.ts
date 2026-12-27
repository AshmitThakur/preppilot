import { z } from "zod";

/**
 * The shape every dossier must have. The AI's answer is parsed against this;
 * anything that doesn't match is retried or handed to the next model.
 */
export const DossierSchema = z.object({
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
  questions: z.array(z.string().min(1)).min(5).max(10),
  match: z
    .object({
      score: z.number().min(0).max(10),
      strengths: z.array(z.string().min(1)).max(3),
      gaps: z.array(z.string().min(1)).max(3),
    })
    .nullable()
    .describe("Resume vs job description. null when no resume was given"),
  askThem: z.array(z.string().min(1)).min(3).max(5),
});

export type Dossier = z.infer<typeof DossierSchema>;

/** JSON Schema version, sent to the model so it knows the exact shape to return. */
const jsonSchema: Record<string, unknown> = { ...z.toJSONSchema(DossierSchema) };
delete jsonSchema.$schema; // models don't need the "$schema" URL
export const dossierJsonSchema = jsonSchema;

/** What the browser sends to /api/dossier. */
export const DossierRequestSchema = z.object({
  company: z.string().trim().min(2, "Enter the company name.").max(120),
  jobDescription: z
    .string()
    .trim()
    .min(80, "Paste at least a few lines of the job description.")
    .max(20000),
});
