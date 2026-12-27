import { briefSchema, FeedbackSchema, toJsonSchema } from "./schema";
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
${resumeText ?? "(none given)"}

Rules:
- Use only facts found in the research or the job description. Never invent numbers, funding, or news.
- For each news item, set "source" to the number of the research source it came from.
- If a company fact is unknown, write "Not found in research" instead of guessing.
- "questions" are what the interviewer asks the candidate, worded as the interviewer would say them. Anything the
  candidate would ask (about the team, the company's plans, what success looks like) belongs only in "askThem".
- Write 8 to 10 questions, most likely first, and make the first three different kinds. Mix 3 or 4 on the skills this
  role needs, ${resumeText ? "2 or 3 on the resume, " : ""}2 on behaviour, and exactly 1 short case: a small, realistic problem from this job to
  talk through in five minutes.
${
  resumeText
    ? `- Ask about a resume project on its own terms. Only connect it to this company or role when the link is obvious.
  If a project doesn't fit, leave it out.
- "requirements" are the job's 4 to 6 main requirements, each a different skill or kind of experience. Skip anything a
  resume can't show, like a start date. Read the whole resume for each one, including projects and studies, and count
  things that amount to the same skill (Postgres proves SQL). Copy the single strongest proof word for word. Only then
  decide between met, partly and missing. Never call something a gap if the resume shows it.`
    : `- There is no resume, so don't write questions of kind "resume" or guess what the candidate has done.`
}
- Plain, specific language. No hype words like "revolutionary" or "cutting-edge".
- Return ONLY valid JSON matching this JSON Schema, with no extra text:
${JSON.stringify(toJsonSchema(briefSchema(resumeText)))}`;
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
