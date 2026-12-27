const MAX_WORDS = 8;

/** A word that nearly always appears in a job title. */
const JOB_WORD =
  /\b(intern(ship)?|trainee|apprentice|engineer|developer|programmer|designer|analyst|scientist|manager|lead|architect|consultant|associate|executive|specialist|administrator|coordinator|assistant|officer|writer|editor|researcher|recruiter|accountant|teacher|nurse|sde|sdet)\b/i;

/** Lines like "Role: Backend Engineer" say it outright. */
const LABEL = /^(?:job title|title|job role|role|position|designation)\s*[:\-–]\s*(.+)$/i;

/** "We are hiring a Data Analyst to..." The title is the part before the next small word or punctuation mark. */
const HIRING = /\b(?:hiring|looking for|seeking)\s+(?:an?|our next)\s+(.+?)(?=\s+(?:to|who|with|for|in|at|on|that)\b|[,.;:(]|$)/i;

function asTitle(text: string | undefined): string | null {
  const title = text?.trim().replace(/[.,;:]+$/, "") ?? "";
  if (!title || title.split(/\s+/).length > MAX_WORDS || !JOB_WORD.test(title)) return null;
  return title[0].toUpperCase() + title.slice(1);
}

/**
 * Finds the job title in a pasted job description, or returns null when it isn't clear.
 * It only ever returns words that are in the text, so it can miss a title but can't make one up.
 */
export function findJobTitle(jobDescription: string): string | null {
  const lines = jobDescription.split(/\n+/).map((line) => line.trim()).filter(Boolean);

  for (const line of lines) {
    const labelled = asTitle(LABEL.exec(line)?.[1]);
    if (labelled) return labelled;
  }
  // A short line near the top is usually the heading. A full stop means it is a sentence instead.
  for (const line of lines.slice(0, 5)) {
    if (!/[.!?:]$/.test(line)) {
      const heading = asTitle(line);
      if (heading) return heading;
    }
  }
  return asTitle(HIRING.exec(lines.join(" "))?.[1]);
}
