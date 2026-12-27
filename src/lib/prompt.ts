import { dossierJsonSchema } from "./schema";
import type { Source } from "./research";

type PromptInput = {
  company: string;
  jobDescription: string;
  resumeText: string | null;
  sources: Source[];
};

export function buildPrompt({ company, jobDescription, resumeText, sources }: PromptInput) {
  const sourceList = sources.length
    ? sources.map((s) => `[${s.n}] ${s.title}\n${s.url}\n${s.snippet}`).join("\n\n")
    : "(No research available. Use only the job description, and write \"Not found in research\" for company facts.)";

  return `You are preparing a one-page interview brief for a candidate.

Company: ${company}

Job description:
${jobDescription}

Research (numbered sources):
${sourceList}

Candidate resume:
${resumeText ?? "(none given; set \"match\" to null)"}

Rules:
- Use only facts found in the research or the job description. Never invent numbers, funding, or news.
- For each news item, set "source" to the number of the research source it came from.
- If a company fact is unknown, write "Not found in research" instead of guessing.
- Questions must be specific to this role, and to the resume when one is given.
- Plain, specific language. No hype words like "revolutionary" or "cutting-edge".
- Return ONLY valid JSON matching this JSON Schema, with no extra text:
${JSON.stringify(dossierJsonSchema)}`;
}

export function buildRetryPrompt(original: string, problem: string) {
  return `${original}

Your previous answer was rejected for this reason:
${problem}

Return the corrected JSON only.`;
}
