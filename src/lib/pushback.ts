import { z } from "zod";

/** Pushback practice: the AI questions the weakest thing you said, twice, then fills in a scorecard. Nothing is saved. */
export const ROUNDS = 2;

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** True when `quote` is in `text`, word after word. Capitals and commas may differ, but the words may not. */
export function isQuote(quote: string, text: string): boolean {
  const wanted = words(quote).join(" ");
  return wanted !== "" && ` ${words(text).join(" ")} `.includes(` ${wanted} `);
}

/** Splits `text` around the quote, so it can be marked where it was said. Null when it isn't in there. */
export function cutOut(quote: string, text: string): { before: string; claim: string; after: string } | null {
  const inside = words(quote).join("[^\\p{L}\\p{M}\\p{N}]+");
  if (!inside) return null;
  // Whole words only. A comma or full stop right behind the quote stays with it.
  const found = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])(${inside}(?![\\p{L}\\p{M}\\p{N}])[^\\p{L}\\p{M}\\p{N}\\s]*)`, "iu").exec(text);
  if (!found) return null;
  const start = found.index + found[1].length;
  return { before: text.slice(0, start).trimEnd(), claim: found[2], after: text.slice(start + found[2].length).trimStart() };
}

const quoteFrom = (said: string[]) =>
  z
    .string()
    .describe("The candidate's own words, copied exactly and in one piece, under 20 words")
    .refine((quote) => said.some((answer) => isQuote(quote, answer)), "This isn't in the candidate's answers. Copy their words exactly, in one piece, with nothing added or left out.");

/** `said` is each answer so far, so a quote that isn't theirs is sent back to the AI. */
export const followUpSchema = (said: string[], asked: string[]) =>
  z.object({
    claim: quoteFrom(said),
    followUp: z
      .string()
      .min(1)
      .describe("One short, tough follow-up question about that claim, as the interviewer would say it aloud, under 25 words")
      .refine((question) => !asked.some((q) => words(q).join(" ") === words(question).join(" ")), "You already asked this. Ask something else."),
  });

export type FollowUp = z.infer<ReturnType<typeof followUpSchema>>;

export const SCORES = {
  clarity: "Clarity",
  structure: "Structure",
  evidence: "Evidence",
  defence: "Defending your point",
} as const;

export function scorecardSchema(said: string[]) {
  const row = (what: string) =>
    z.object({
      score: z.number().int().min(1).max(5).describe(`${what} 1 is poor, 3 is fine, 5 is excellent`),
      reason: z.string().min(1).describe("Why, under 20 words, to the candidate as 'you'"),
      quote: quoteFrom(said),
    });
  return z.object({
    clarity: row("How easy the answers are to follow."),
    structure: row("Whether they go in a sensible order: the situation, what they did, the result."),
    evidence: row("Whether claims come with numbers, examples or how they were measured."),
    defence: row("How well they answered the two follow-ups."),
    fix: z.string().min(1).describe("The one thing to say better next time, in one sentence"),
  });
}

export type Scorecard = z.infer<ReturnType<typeof scorecardSchema>>;

/** The score to work on first: the lowest one. Null when they are all the same. */
export function lowestScore(card: Scorecard): keyof typeof SCORES | null {
  // When two are equally low, proof matters more than polish.
  const keys = ["evidence", "defence", "structure", "clarity"] as const;
  const lowest = keys.reduce((low, key) => (card[key].score < card[low].score ? key : low));
  return keys.every((key) => card[key].score === card[lowest].score) ? null : lowest;
}

const answer = z.string().trim().min(20, "Say or write at least a sentence or two.").max(4000, "Keep it under 4,000 characters.");

/** What the browser sends to /api/pushback: the first answer, and each follow-up with the reply to it. */
export const PushbackRequestSchema = z.object({
  dossierId: z.uuid(),
  questionIndex: z.number().int().min(0),
  answer,
  rounds: z.array(z.object({ followUp: z.string().trim().min(1).max(500), reply: answer })).max(ROUNDS),
});

export type Round = z.infer<typeof PushbackRequestSchema>["rounds"][number];
