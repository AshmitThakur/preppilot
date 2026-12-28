import { describe, expect, it } from "vitest";
import { geminiAudioType } from "./audio";
import { buildFollowUpPrompt, buildScorecardPrompt } from "./prompt";
import { pushbackExample, pushbackMoment } from "./pushback-example";
import { cutOut, followUpSchema, isQuote, lowestScore, PushbackRequestSchema, ROUNDS, scorecardSchema } from "./pushback";

const first = "Um, I built a mess menu app in React. It was really fast, and I improved performance by 50%.";
const reply = "I timed the page before and after, on my own phone.";

describe("isQuote", () => {
  it.each([
    ["I improved performance by 50%", true],
    ["it was REALLY fast and i improved", true], // capitals and commas don't matter
    ["I improved performance by 80%", false],
    ["I built a fast app", false], // their words, but not in this order
    ["prove", false], // only part of a word
    ["", false],
  ])("%s", (quote, expected) => expect(isQuote(quote, first)).toBe(expected));

  it("works in Hindi", () => {
    expect(isQuote("ऐप को तेज़ बनाया", "मैंने ऐप को तेज़ बनाया।")).toBe(true);
  });
});

describe("cutOut", () => {
  it("finds the claim where it was said, and loses nothing", () => {
    expect(cutOut("it was really fast", first)).toEqual({
      before: "Um, I built a mess menu app in React.",
      claim: "It was really fast,",
      after: "and I improved performance by 50%.",
    });
  });

  it("works at both ends, in Hindi, and with symbols in between", () => {
    expect(cutOut("Um I built", first)).toMatchObject({ before: "", claim: "Um, I built" });
    expect(cutOut("performance by 50", first)).toMatchObject({ claim: "performance by 50%.", after: "" });
    expect(cutOut("तेज़ बनाया", "मैंने ऐप को तेज़ बनाया।")).toEqual({ before: "मैंने ऐप को", claim: "तेज़ बनाया।", after: "" });
  });

  it("only takes whole words that are really there", () => {
    expect(cutOut("prove", first)).toBeNull();
    expect(cutOut("I improved it by 80%", first)).toBeNull();
    expect(cutOut("?!", first)).toBeNull();
  });
});

describe("the score to fix first", () => {
  const card = pushbackExample.card;
  const scores = (clarity: number, structure: number, evidence: number, defence: number) => ({
    ...card,
    clarity: { ...card.clarity, score: clarity },
    structure: { ...card.structure, score: structure },
    evidence: { ...card.evidence, score: evidence },
    defence: { ...card.defence, score: defence },
  });

  it("is the lowest one, and proof comes first when two are as low", () => {
    expect(lowestScore(scores(4, 1, 2, 4))).toBe("structure");
    expect(lowestScore(scores(2, 3, 2, 4))).toBe("evidence");
  });

  it("is nothing when they are all the same", () => expect(lowestScore(scores(5, 5, 5, 5))).toBeNull());
});

describe("a follow-up", () => {
  const schema = followUpSchema([first, reply], ["How did you measure that?"]);
  const ask = (claim: string, followUp: string) => schema.safeParse({ claim, followUp }).success;

  it("must be about something they really said", () => {
    expect(ask("I improved performance by 50%", "50% of what?")).toBe(true);
    expect(ask("I led a team of ten", "What did they do?")).toBe(false);
  });

  it("can't join the end of one answer to the start of the next", () => {
    expect(ask("performance by 50% I timed the page", "Really?")).toBe(false);
  });

  it("can't be asked twice", () => {
    expect(ask("I improved performance by 50%", "how did you measure that")).toBe(false);
  });
});

describe("the scorecard", () => {
  const row = { score: 3, reason: "Fine", quote: "I timed the page" };
  const card = { clarity: row, structure: row, evidence: row, defence: row, fix: "Say how many times you measured." };

  it("needs a real quote for every score, from 1 to 5", () => {
    const schema = scorecardSchema([first, reply]);
    expect(schema.safeParse(card).success).toBe(true);
    expect(schema.safeParse({ ...card, evidence: { ...row, quote: "I ran a load test" } }).success).toBe(false);
    expect(schema.safeParse({ ...card, clarity: { ...row, score: 6 } }).success).toBe(false);
  });
});

describe("what /api/pushback accepts", () => {
  const body = { dossierId: "00000000-0000-4000-8000-000000000100", questionIndex: 0, answer: first, rounds: [] as object[] };
  const round = { followUp: "50% of what?", reply };
  it("takes at most two rounds, with a real reply in each", () => {
    expect(PushbackRequestSchema.safeParse(body).success).toBe(true);
    expect(PushbackRequestSchema.safeParse({ ...body, rounds: [round, round] }).success).toBe(true);
    expect(PushbackRequestSchema.safeParse({ ...body, rounds: [round, round, round] }).success).toBe(false);
    expect(PushbackRequestSchema.safeParse({ ...body, rounds: [{ ...round, reply: "No." }] }).success).toBe(false);
  });
});

it("puts the whole conversation in both prompts", () => {
  const talk = { company: "Acme", role: "Intern", question: "Tell me about a project.", answer: first, rounds: [{ followUp: "50% of what?", reply }] };
  for (const prompt of [buildFollowUpPrompt(talk), buildScorecardPrompt(talk)]) {
    for (const part of ["Tell me about a project.", first, "50% of what?", reply]) expect(prompt).toContain(part);
  }
});

it("knows which recordings Gemini can take", () => {
  expect(geminiAudioType("audio/webm;codecs=opus")).toBe("audio/webm");
  expect(geminiAudioType("audio/mp4")).toBe("audio/m4a");
  expect(geminiAudioType("video/mp4")).toBeNull();
  expect(geminiAudioType("")).toBeNull();
});

it("the written example follows the same rules as a real practice", () => {
  const { answer, rounds, card } = pushbackExample;
  expect(rounds).toHaveLength(ROUNDS);
  expect(scorecardSchema([answer, ...rounds.map((r) => r.reply)]).safeParse(card).success).toBe(true);
  // Each claim is in the answer it is shown in.
  expect(cutOut(rounds[0].claim, answer)).not.toBeNull();
  expect(cutOut(rounds[1].claim, rounds[0].reply)).not.toBeNull();
  expect(cutOut(pushbackMoment.claim, pushbackMoment.answer)).not.toBeNull();
});
