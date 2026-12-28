import { z } from "zod";
import { isQuote } from "./pushback";

/** Turns what somebody says about a job into the boarding pass on New brief. */
export const DESCRIBE_SECONDS = 60;

const said = z.string().describe("Their own words for this, copied exactly from what they said, in one piece. Empty if they didn't say it");

export const DescribeSchema = z.object({
  company: z.object({
    said,
    name: z.string().describe("The same name in English letters, exactly as they said it. Empty if they didn't say it"),
    maybe: z.string().describe("The real company they probably mean, if this isn't exactly how its name is written, like 'Flipkart' for 'flip cart'. Otherwise empty"),
  }),
  role: z.object({ said, title: z.string().describe("The job title in English, with nothing added. Empty if they didn't say it") }),
  details: z
    .array(z.object({ said, text: z.string().describe("The same thing as one short line in clear English, with nothing added") }))
    .max(12)
    .describe("Each thing they said about the work, the skills, the experience, the place, the pay or who can apply"),
});

type AiDescription = z.infer<typeof DescribeSchema>;

/** What /api/describe sends back, to put in the form. Anything they didn't say is empty. */
export type Description = {
  company: string;
  heard: string; // the company name the way it was heard, to check
  maybe: string; // "Did you mean...?"
  role: string;
  details: string[];
};

const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
const isEnglish = (text: string) => /^[\x20-\x7e]+$/.test(text);

/** Keeps only what they really said. `problems` is for the AI, so it can copy the words properly. */
export function checkDescription(ai: AiDescription, text: string): { description: Description; problems: string[] } {
  const problems: string[] = [];
  const isSaid = (quote: string, where: string) => {
    if (!quote.trim()) return false;
    if (isQuote(quote, text)) return true;
    problems.push(`${where}: "${quote}" isn't what they said. Copy their words exactly, or leave it out.`);
    return false;
  };

  const { company, role } = ai;
  const hasCompany = isSaid(company.said, "company.said") && company.name.trim() !== "";
  // "bling kit" may well be Blinkit, but that is for the person to say.
  const changed = isEnglish(company.said) && letters(company.said) !== letters(company.name);
  const name = changed ? company.said.trim() : company.name.trim();
  const maybe = [company.maybe.trim(), changed ? company.name.trim() : ""].find((m) => m && m.toLowerCase() !== name.toLowerCase()) ?? "";

  const lines = ai.details.filter((d, i) => isSaid(d.said, `details.${i}.said`)).map((d) => d.text.trim());
  return {
    description: {
      company: hasCompany ? name : "",
      heard: hasCompany ? company.said.trim() : "",
      maybe: hasCompany ? maybe : "",
      role: isSaid(role.said, "role.said") ? role.title.trim() : "",
      details: [...new Set(lines.filter(Boolean))],
    },
    problems,
  };
}

export const isNothing = ({ company, role, details }: Description) => !company && !role && !details.length;

/** With this few details, it's worth looking for the real job post. */
export const hasFewDetails = (details: string[]) => details.length < 4;

const SHORT_WORDS = 60; // a real job post is longer than this

/** True when there is no real job description to go on, so the brief has to say it is only a rough guide. */
export const isShort = (jobDescription: string) => jobDescription.trim().split(/\s+/).length < SHORT_WORDS;

/** Splits the text the form sends ("Role: Data Analyst", then a line for each thing they said). Null for any other text. */
export function splitDescription(jobDescription: string): { title: string; details: string[] } | null {
  const [first, ...rest] = jobDescription.trim().split("\n");
  const title = /^Role: (.+)/.exec(first)?.[1].trim();
  return title ? { title, details: rest.map((line) => line.replace(/^[-•*\s]+/, "").trim()).filter(Boolean) } : null;
}

/** The role in a brief from a short description. Code writes it, because the AI adds duties that nobody mentioned. */
export function roleInTheirWords(jobDescription: string): string | null {
  const job = isShort(jobDescription) ? splitDescription(jobDescription) : null;
  if (!job) return null;
  if (!job.details.length) return `${job.title}. You didn't tell us anything else about the job.`;
  return `${job.title}. What you told us: ${job.details.map((d) => d.replace(/[.;]+$/, "")).join("; ")}.`;
}

/** Words that fit any job, so sharing one of them proves nothing. */
const COMMON = new Set("a an and the of in on to for with or is are be must should have has know knowledge knowing experience experienced skill skills work working ability able good strong basic understanding required using use some".split(" "));
const meaningful = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\p{M}\p{N}+#]+/gu) ?? [])
    .filter((word) => !COMMON.has(word))
    .map((word) => (word.length > 5 ? word.replace(/(ing|ed|es|s)$/, "") : word)); // "testing" and "tested" are both "test"

/** True when they really mentioned this requirement. The job title alone isn't one. */
export function wasMentioned(requirement: string, jobDescription: string): boolean {
  const told = new Set(meaningful(splitDescription(jobDescription)?.details.join("\n") ?? jobDescription));
  return meaningful(requirement).some((word) => told.has(word));
}

/** Long typed text is a pasted job post, and is kept word for word. Speech never is, however long somebody talks. */
export const isJobPost = (text: string, spoken: boolean) => !spoken && !isShort(text);

/** The longest text /api/describe reads. A job post names the company and the role well before this. */
export const DESCRIBE_LETTERS = 4000;

export const SHORT_NOTE = "This brief is based on a short description, not the full job post. So the match score is only a rough guide.";
export const SHORT_NOTE_NO_MATCH = "This brief is based on a short description, not the full job post. So take the role and the questions as a rough guide.";

/** What the browser sends to /api/describe. */
export const DescribeRequestSchema = z.object({
  text: z.string().trim().min(10, "Say a little more about the job.").max(DESCRIBE_LETTERS, "Keep it under 4,000 characters."),
});
