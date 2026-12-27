/** The kinds of likely question a brief mixes together. */
export const QUESTION_KINDS = ["role", "resume", "behaviour", "case"] as const;

export type Question = { kind: (typeof QUESTION_KINDS)[number]; question: string };

export const MIN_QUESTIONS = 8;
export const MAX_QUESTIONS = 10;

/** Typical things a candidate asks. Kept narrow, so real interview questions aren't thrown away. */
const CANDIDATE_ASKS = [
  /\b(do|does|is|are|will|has) (your|the|this) (\w+ )?(team|company)\b/i, // "How does your team review code?"
  /\bsuccess look like\b.*\b(role|position|job|intern\w*|hire|first)\b/i,
  /\b(can|could|may|will|would) i (be|get|have|work|expect|ask)\b/i, // "What would I be working on?"
  /\bnext steps?\b.*\b(process|interview|hiring)\b/i,
  /\bdo you (like|enjoy)\b.*\babout working (here|at)\b/i,
];

/** True when a question sounds like the candidate asking the interviewer, not the other way round. */
export function askedByCandidate(question: string): boolean {
  return CANDIDATE_ASKS.some((pattern) => pattern.test(question));
}

/** What is wrong with a list of likely questions, in words the AI can act on. Null when it's fine. */
export function questionsProblem(questions: Question[], hasResume: boolean): string | null {
  const wrongWay = questions.filter((q) => askedByCandidate(q.question));
  const good = questions.filter((q) => !askedByCandidate(q.question));
  const count = (kind: Question["kind"]) => good.filter((q) => q.kind === kind).length;

  if (good.length < MIN_QUESTIONS) {
    const examples = wrongWay.map((q) => `"${q.question}"`).join(", ");
    return `Only ${good.length} questions are ones the interviewer asks. The candidate would ask these: ${examples}`;
  }
  if (count("role") === 0) return "Add at least one question of kind role.";
  if (count("behaviour") === 0) return "Add at least one question of kind behaviour.";
  if (count("case") !== 1) return `There must be exactly one question of kind case, not ${count("case")}.`;
  if (hasResume && count("resume") === 0) return "Add at least one question of kind resume.";
  if (!hasResume && count("resume") > 0) return "There is no resume, so remove the questions of kind resume.";
  return null;
}

/** The question to practise next: the first one that isn't ticked, or the first one when they all are. */
export function firstUnready(ready: number[], count: number): number {
  const next = Array.from({ length: count }, (_, i) => i).find((i) => !ready.includes(i));
  return next ?? 0;
}
