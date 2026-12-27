import { DossierSchema, FeedbackSchema, toJsonSchema } from "./schema";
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
${JSON.stringify(toJsonSchema(DossierSchema))}`;
}

type FeedbackInput = { company: string; role: string; question: string; answer: string };

export function buildFeedbackPrompt({ company, role, question, answer }: FeedbackInput) {
  return `You are helping a candidate practise for an interview. Give feedback on their answer.

Company: ${company}

The role:
${role}

Interview question:
${question}

Candidate's answer:
${answer}

Rules:
- Judge only what the candidate wrote. Never invent experience or facts for them.
- Be honest. If the answer is weak, vague or off topic, say so kindly and clearly.
- Speak to the candidate as "you". Short, plain sentences. No hype.
- Return ONLY valid JSON matching this JSON Schema, with no extra text:
${JSON.stringify(toJsonSchema(FeedbackSchema))}`;
}

export function buildRetryPrompt(original: string, problem: string) {
  return `${original}

Your previous answer was rejected for this reason:
${problem}

Return the corrected JSON only.`;
}
