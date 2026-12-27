import type { AiBrief } from "./schema";
import { sampleResult } from "./sample";

const KINDS = ["role", "resume", "behaviour", "role", "role", "role", "behaviour", "case"] as const;

/** For tests only: the sample brief, written the way the AI has to answer. */
export const aiBrief: AiBrief = {
  ...sampleResult.dossier,
  questions: sampleResult.dossier.questions.map((question, i) => ({ kind: KINDS[i], question })),
};

/** The same brief when there was no resume. */
export const aiBriefNoResume: AiBrief = {
  ...aiBrief,
  match: null,
  questions: aiBrief.questions.map((q) => (q.kind === "resume" ? { ...q, kind: "role" } : q)),
};
