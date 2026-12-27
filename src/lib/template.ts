import { resultsHeadline } from "./company";
import type { Dossier } from "./schema";
import type { Source } from "./research";

/** Web pages arrive as Markdown. Keep the words, drop the symbols. "C#" and "#1" are left alone. */
function stripMarkdown(text: string): string {
  return text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // [text](link) -> text
    .replace(/^\s*(?:[-+*]|>)\s+/gm, "") // list and quote markers
    .replace(/(?<!\w)#+(?!\d)|\*+|`+|__+/g, "") // headings, bold, code
    .replace(/\s+/g, " ")
    .trim();
}

/** Cut long text at a space, so it never ends in the middle of a word. */
function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${lastSpace > 0 ? cut.slice(0, lastSpace) : cut}...`;
}

/**
 * Last resort when every model fails: a plain brief built without AI,
 * from the research results and generic, still-useful questions.
 */
export function templateDossier({
  company,
  jobDescription,
  sources,
}: {
  company: string;
  jobDescription: string;
  sources: Source[];
}): Dossier {
  const page = sources.find((s) => s.kind === "overview");
  const about = shorten(stripMarkdown(page?.snippet ?? ""), 300);
  const firstLines = jobDescription.split(/\n+/).map((l) => l.trim()).filter(Boolean).slice(0, 3).join(" ");

  return {
    company: { ...(page && about ? { about: { text: about, source: page.n } } : {}), ...resultsHeadline(sources) },
    news: sources
      .filter((s) => s.kind === "news")
      .slice(0, 3)
      .map((s) => ({ headline: s.title, source: s.n })),
    role: shorten(firstLines, 500) || "See the job description.",
    questions: [
      `Why do you want to work at ${company}?`,
      "Walk me through a project you're proud of. What would you do differently now?",
      "Tell me about a time something you built broke. How did you find and fix the problem?",
      "Which part of this job description excites you most, and which part would be hardest for you?",
      "How do you learn a new tool or technology quickly?",
      "Tell me about a time you disagreed with someone on a project. What happened?",
      "Tell me about a time you had more work than you could finish. How did you choose what to do first?",
      "A user reports a problem you can't reproduce. Talk me through what you would do.",
    ],
    eligibility: [],
    match: null,
    askThem: [
      "What would success look like for this role in the first month?",
      "What is the team working on right now that I'd be part of?",
      "How do you give feedback to someone new on the team?",
    ],
  };
}
