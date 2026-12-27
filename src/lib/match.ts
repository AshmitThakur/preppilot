/** How well the resume shows one thing the job asks for. */
export const STATUSES = ["met", "partly", "missing"] as const;

export type Requirement = {
  requirement: string;
  proof: string; // copied from the resume, "" when there is none
  status: (typeof STATUSES)[number];
  gap: string; // what the resume doesn't show, "" when met
};

/** The resume match in a saved brief. Briefs made before requirements existed have `strengths` instead. */
export type Match = {
  score: number;
  gaps: string[]; // biggest first
  requirements?: Requirement[];
  strengths?: string[];
};

const POINTS = { met: 1, partly: 0.5, missing: 0 };
const ENOUGH_WORDS = 0.8;

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}+#]+/gu) ?? [];

/**
 * True when nearly all the words of `proof` are in the resume. Not an exact search, because
 * text pulled out of a PDF can have odd spaces and line breaks.
 */
export function inResume(proof: string, resumeText: string): boolean {
  const known = new Set(words(resumeText));
  const used = words(proof);
  return used.length > 0 && used.filter((word) => known.has(word)).length / used.length >= ENOUGH_WORDS;
}

/** What is wrong with the AI's list of requirements, in words it can act on. Null when it's fine. */
export function requirementsProblem(requirements: Requirement[], resumeText: string): string | null {
  for (const { requirement, proof, status, gap } of requirements) {
    const proven = inResume(proof, resumeText);
    if (status !== "missing" && !proven) {
      return `"${requirement}" is marked ${status}, but its proof isn't in the resume. Copy the proof word for word, or mark it missing.`;
    }
    if (status === "missing" && proven) {
      return `"${requirement}" is marked missing, but has proof from the resume. Mark it met or partly, or remove the proof.`;
    }
    if (status !== "met" && !gap.trim()) return `"${requirement}" is marked ${status}, so say what the gap is.`;
  }
  return null;
}

/**
 * Turns the requirements into a score and a list of gaps. Met is worth 1, partly 0.5 and missing 0.
 * Gaps only come from requirements that aren't met, so they can't contradict the strengths.
 */
export function scoreMatch(requirements: Requirement[]): Match {
  const points = requirements.reduce((sum, r) => sum + POINTS[r.status], 0);
  const gapsOf = (status: Requirement["status"]) => requirements.filter((r) => r.status === status).map((r) => r.gap);
  return {
    score: Math.round((points / requirements.length) * 10),
    gaps: [...gapsOf("missing"), ...gapsOf("partly")],
    // Anything written as proof of a missing requirement isn't from the resume, so don't show it.
    requirements: requirements.map((r) => ({
      ...r,
      proof: r.status === "missing" ? "" : r.proof,
      gap: r.status === "met" ? "" : r.gap,
    })),
  };
}
