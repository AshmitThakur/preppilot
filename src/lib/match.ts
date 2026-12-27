/** How well the resume shows one thing the job asks for. */
export const STATUSES = ["met", "partly", "missing"] as const;

/** Where a requirement comes from: something the person will do in the job, or something the company looks for. */
export const REQUIREMENT_KINDS = ["duty", "skill"] as const;

export type Requirement = {
  requirement: string;
  proof: string; // copied from the resume, "" when there is none
  status: (typeof STATUSES)[number];
  gap: string; // what the resume doesn't show, "" when met
};

/** A requirement as the AI sends it. The kind is only used to check the list, so it isn't saved. */
export type AiRequirement = Requirement & { kind: (typeof REQUIREMENT_KINDS)[number] };

/** The requirement with the thinnest proof, and what to have ready for it. */
export type Weakest = { requirement: string; prepare: string };

/** The resume match in a saved brief. Briefs made before requirements existed have `strengths` instead. */
export type Match = {
  score: number;
  gaps: string[]; // biggest first
  requirements?: Requirement[];
  weakest?: Weakest; // only when everything is met, so there is no gap to show
  strengths?: string[];
};

export const MIN_REQUIREMENTS = 6;
export const MAX_REQUIREMENTS = 8;
const MIN_DUTIES = 2;

const POINTS = { met: 1, partly: 0.5, missing: 0 };
/** For a skill that is only named, so a long skills list can't beat somebody who did the work. */
const LISTED_POINTS = 0.25;
const ENOUGH_WORDS = 0.8;

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}+#]+/gu) ?? [];

/**
 * True when nearly all the words of `quote` are in `text`. Not an exact search, because
 * text pulled out of a PDF can have odd spaces and line breaks.
 */
export function comesFrom(quote: string, text: string): boolean {
  const known = new Set(words(text));
  const used = words(quote);
  return used.length > 0 && used.filter((word) => known.has(word)).length / used.length >= ENOUGH_WORDS;
}

/** Who may apply: the year, degree, marks or place. These are shown on their own and never scored. */
const ELIGIBILITY =
  /\b(batch|(class|year) of|20[2-4]\d|c?gpa|final[- ]year|pre-?final|graduat(e|es|ing|ion)|degree|b\.? ?tech|m\.? ?tech|branch(es)? of|relocat\w*|on-?site|work from (the )?office|based in|notice period|start date)\b/i;

/** Words that show somebody did something: "built", "wrote", "designed", "launching". */
const DID = /\b(built|wrote|made|led|ran|won|grew|taught|cut|set up|did|gave|sold|began|kept|brought|\p{L}{2,}ed|(build|develop|writ|lead|design|creat|manag|runn|mak|launch|work)ing)\b/giu;
/** They look like the words above, but only describe a person or a subject. */
const NOT_DID = /^(skilled|experienced|advanced|certified|interested|embedded|distributed|applied|oriented|supervised|unsupervised|based|related|automated|detailed|limited|required|completed|need|speed|working)$/i;
/** Ways of claiming a skill without showing it. */
const CLAIM = /\b(knowledge|familiar\w*|proficien\w*|skills?|skilled|experienced? (in|with)|comfortable|understanding|expertise|hands-on|coursework|course|certified)\b/i;

/** True when the proof only names a skill, like "Skills: Python, SQL", and never says what was done with it. */
export function isOnlyListed(proof: string): boolean {
  if ((proof.match(DID) ?? []).some((word) => !NOT_DID.test(word))) return false;
  const parts = proof.replace(/^[^:]{1,40}:/, "").split(/[,;|/•·\n]+/).filter((part) => part.trim());
  return CLAIM.test(proof) || parts.every((part) => words(part).length <= 3);
}

/** What is wrong with the AI's list of requirements, in words it can act on. Null when it's fine. */
export function requirementsProblem(requirements: AiRequirement[], resumeText: string, minDuties = MIN_DUTIES): string | null {
  const duties = requirements.filter((r) => r.kind === "duty").length;
  if (requirements.length && duties < minDuties) {
    return `Only ${duties} requirements are of kind duty. Include at least ${minDuties} of the main things the person will do in this job.`;
  }
  for (const { requirement, proof, status, gap } of requirements) {
    if (ELIGIBILITY.test(requirement)) {
      const instead = minDuties ? "and add a real duty or skill instead" : "and leave it out here";
      return `"${requirement}" is about who can apply. Move it to "eligibility" ${instead}.`;
    }
    const proven = comesFrom(proof, resumeText);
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
 * Turns the requirements into a score and a list of gaps. Met is worth 1, partly 0.5, only listed 0.25
 * and missing 0.
 * Gaps only come from requirements that aren't met, so they can't contradict the strengths.
 * A full 10 is possible, but then the weakest requirement is kept, so there is always something to prepare.
 */
export function scoreMatch(judged: Requirement[], weakest?: Weakest): Match {
  const requirements = judged.map(settle);
  const points = requirements.reduce((sum, r) => sum + (r.status === "partly" && isOnlyListed(r.proof) ? LISTED_POINTS : POINTS[r.status]), 0);
  const gapsOf = (status: Requirement["status"]) => requirements.filter((r) => r.status === status).map((r) => r.gap);
  return {
    score: Math.round((points / requirements.length) * 10),
    gaps: [...gapsOf("missing"), ...gapsOf("partly")],
    requirements,
    ...(weakest && requirements.every((r) => r.status === "met") ? { weakest } : {}),
  };
}

/** Tidies one requirement, and lowers "met" to "partly" when the skill is only listed. */
function settle({ requirement, proof, status, gap }: Requirement): Requirement {
  if (status === "met" && isOnlyListed(proof)) {
    return { requirement, proof, status: "partly", gap: `${requirement} is listed, with no example of using it` };
  }
  // Anything written as proof of a missing requirement isn't from the resume, so don't show it.
  return { requirement, proof: status === "missing" ? "" : proof, status, gap: status === "met" ? "" : gap };
}
