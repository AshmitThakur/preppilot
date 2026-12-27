import { sampleResult } from "./sample";
import { COMPANY_FACTS, type Company, type Fact } from "./company";
import type { AiBrief } from "./schema";

const { match, eligibility = [], company, ...rest } = sampleResult.dossier;
const NOTHING: Fact = { text: "", source: 0 };

/** For tests only: company facts the way the AI has to answer, where the ones it can't find are empty. */
export const aiFacts = (facts: Company) =>
  Object.fromEntries(Object.keys(COMPANY_FACTS).map((name) => [name, facts[name as keyof Company] ?? NOTHING])) as AiBrief["company"];

const brief = { ...rest, company: aiFacts(company as Company) };
const REQUIREMENT_KINDS = ["skill", "skill", "skill", "duty", "duty", "skill"] as const;
const KINDS = ["role", "resume", "behaviour", "role", "role", "role", "behaviour", "case"] as const;

/** For tests only: a resume that contains all the proof in the sample brief. */
export const resumeText = `Student developer. ${match?.requirements?.map((r) => r.proof).join(". ")}`;

/** For tests only: a job description that says who can apply, in the same words as the sample brief. */
export const jobDescription = `Build and fix features for shops. ${eligibility.join(". ")}.`;

/** For tests only: the sample brief, written the way the AI has to answer. */
export const aiBrief: AiBrief = {
  ...brief,
  eligibility,
  questions: brief.questions.map((question, i) => ({ kind: KINDS[i], question })),
  requirements: match?.requirements?.map((r, i) => ({ ...r, kind: REQUIREMENT_KINDS[i] })),
  weakest: { requirement: "Write tests", prepare: "Explain what you chose not to test, and why." },
};

/** The same brief when there was no resume. */
export const aiBriefNoResume: AiBrief = {
  ...brief,
  eligibility,
  questions: aiBrief.questions.map((q) => (q.kind === "resume" ? { ...q, kind: "role" } : q)),
};
