import { sampleResult } from "./sample";
import type { AiBrief } from "./schema";

const { match, ...brief } = sampleResult.dossier;
const KINDS = ["role", "resume", "behaviour", "role", "role", "role", "behaviour", "case"] as const;

/** For tests only: a resume that contains all the proof in the sample brief. */
export const resumeText = `Student developer. ${match?.requirements?.map((r) => r.proof).join(". ")}`;

/** For tests only: the sample brief, written the way the AI has to answer. */
export const aiBrief: AiBrief = {
  ...brief,
  questions: brief.questions.map((question, i) => ({ kind: KINDS[i], question })),
  requirements: match?.requirements,
};

/** The same brief when there was no resume. */
export const aiBriefNoResume: AiBrief = {
  ...brief,
  questions: aiBrief.questions.map((q) => (q.kind === "resume" ? { ...q, kind: "role" } : q)),
};
