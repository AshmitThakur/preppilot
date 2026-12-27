import type { Dossier } from "./schema";
import type { Source } from "./research";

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
  const firstLines = jobDescription.split(/\n+/).map((l) => l.trim()).filter(Boolean).slice(0, 3).join(" ");

  return {
    company: {
      summary: sources[0]?.snippet.slice(0, 300) || "Not found in research",
      customers: "Not found in research",
      stage: "Not found in research",
    },
    news: sources.slice(0, 3).map((s) => ({ headline: s.title, source: s.n })),
    role: firstLines.slice(0, 500) || "See the job description.",
    questions: [
      `Why do you want to work at ${company}?`,
      "Walk me through a project you're proud of. What would you do differently now?",
      "Tell me about a time something you built broke. How did you find and fix the problem?",
      "Which part of this job description excites you most, and which part would be hardest for you?",
      "How do you learn a new tool or technology quickly?",
    ],
    match: null,
    askThem: [
      "What would success look like for this role in the first month?",
      "What is the team working on right now that I'd be part of?",
      "How do you give interns feedback?",
    ],
  };
}
