import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { askModels, generateDossier } from "./generate";
import { MODELS, type Model } from "./models";
import { sampleResult } from "./sample";
import { aiBrief, aiBriefNoResume, jobDescription, resumeText } from "./test-brief";

// Swap the real AI models for pretend ones, so no test ever calls the internet.
vi.mock("./models", () => ({ MODELS: [] }));

const input = { company: "Acme Pay", jobDescription, resumeText, sources: sampleResult.sources };
const good = JSON.stringify(aiBrief);
const withoutRole = JSON.stringify({ ...aiBrief, role: undefined });

function httpError(status: number) {
  return Object.assign(new Error(`HTTP ${status}`), { status });
}

/** A pretend model. Each call uses the next reply; the last one repeats. An Error is thrown. */
function fakeModel(name: string, ...replies: (string | Error)[]) {
  let calls = 0;
  const generate = vi.fn<Model["generate"]>(async () => {
    const reply = replies[Math.min(calls++, replies.length - 1)];
    if (reply instanceof Error) throw reply;
    return reply;
  });
  return { name, timeoutMs: 30_000, hears: true, available: () => true, generate };
}

function use(...models: Model[]) {
  MODELS.splice(0, MODELS.length, ...models);
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** Runs the chain and skips over any waiting. */
async function run(overrides: Partial<typeof input> | { resumeText: null } | { short: true; jobDescription?: string } = {}) {
  const result = generateDossier({ ...input, ...overrides });
  await vi.runAllTimersAsync();
  return result;
}

describe("fallback chain", () => {
  it("uses the first model when it answers properly", async () => {
    const [a, b] = [fakeModel("a", good), fakeModel("b", good)];
    use(a, b);
    const { dossier, run: info } = await run();
    expect(dossier).toEqual(sampleResult.dossier);
    expect(info).toMatchObject({ model: "a", attempts: 1, fellBack: false, errors: [] });
    expect(b.generate).not.toHaveBeenCalled();
  });

  it("accepts JSON wrapped in ``` fences", async () => {
    use(fakeModel("a", "```json\n" + good + "\n```"));
    expect((await run()).run).toMatchObject({ model: "a", attempts: 1 });
  });

  it("asks the same model again after bad JSON, and says what was wrong", async () => {
    const a = fakeModel("a", "Sorry, I can't", good);
    use(a);
    expect((await run()).run).toMatchObject({ model: "a", attempts: 2, fellBack: false });
    expect(a.generate.mock.calls[1][0]).toContain("Your answer was not valid JSON");
  });

  it("names the missing field when the shape is wrong", async () => {
    const a = fakeModel("a", withoutRole, good);
    use(a);
    await run();
    expect(a.generate.mock.calls[1][0]).toMatch(/did not match the schema:\nrole:/);
  });

  it("gives up on a model after 3 bad answers", async () => {
    const [a, b] = [fakeModel("a", "nope"), fakeModel("b", good)];
    use(a, b);
    expect((await run()).run).toMatchObject({ model: "b", attempts: 4, fellBack: true });
    expect(a.generate).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["a 429", httpError(429)],
    ["a bad key", httpError(400)],
    ["a dropped connection", new TypeError("fetch failed")],
    ["a timeout", new DOMException("Timed out", "TimeoutError")],
  ])("moves straight on after %s", async (_name, error) => {
    const [a, b] = [fakeModel("a", error, good), fakeModel("b", good)];
    use(a, b);
    expect((await run()).run).toMatchObject({ model: "b", attempts: 2 });
    expect(a.generate).toHaveBeenCalledTimes(1);
  });

  it("waits 2 seconds after a 503, then tries the same model once more", async () => {
    const a = fakeModel("a", httpError(503), good);
    use(a);
    const result = generateDossier(input);
    await vi.advanceTimersByTimeAsync(1_900);
    expect(a.generate).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect((await result).run).toMatchObject({ model: "a", attempts: 2, fellBack: false });
  });

  it("moves on after a second 503", async () => {
    const [a, b] = [fakeModel("a", httpError(503)), fakeModel("b", good)];
    use(a, b);
    expect((await run()).run).toMatchObject({ model: "b", attempts: 3 });
  });

  it("stops after 90 seconds, so there is still time for the template", async () => {
    const slow = fakeModel("slow", "nope");
    slow.generate.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve("nope"), 29_000)));
    use(slow, { ...slow, name: "slow too" });
    const { run: info } = await run();
    expect(info.model).toBe("template");
    expect(info.latencyMs).toBeLessThanOrEqual(90_000);
    expect(info.errors.at(-1)).toBe("slow too: skipped, out of time");
  });

  it("gives each model its own time limit", async () => {
    const limit = vi.spyOn(AbortSignal, "timeout");
    use({ ...fakeModel("a", httpError(500)), timeoutMs: 15_000 }, fakeModel("b", good));
    await run();
    expect(limit.mock.calls).toEqual([[15_000], [30_000]]);
    limit.mockRestore();
  });

  it("skips a model that has no key", async () => {
    const a = { ...fakeModel("a", good), available: () => false };
    use(a, fakeModel("b", good));
    expect((await run()).run).toMatchObject({ model: "b", attempts: 1, fellBack: true, errors: ["a: no API key"] });
  });

  it("falls back to the template when every model fails", async () => {
    use(fakeModel("a", httpError(500)), fakeModel("b", httpError(500)));
    const { dossier, run: info } = await run();
    expect(info).toMatchObject({ model: "template", attempts: 2, fellBack: true });
    expect(dossier.questions[0]).toContain("Acme Pay");
  });

  it("keeps the real reason a call failed in the run log", async () => {
    use(fakeModel("a", new TypeError("fetch failed", { cause: new Error("ECONNRESET") })), fakeModel("b", good));
    expect((await run()).run.errors).toEqual(["a attempt 1: call failed (fetch failed: ECONNRESET)"]);
  });

  it("drops news that cites a source we never found", async () => {
    const news = [...sampleResult.dossier.news, { headline: "Made up", source: 99 }];
    use(fakeModel("a", JSON.stringify({ ...aiBrief, news })));
    expect((await run()).dossier.news).toEqual(sampleResult.dossier.news);
    expect((await run({ sources: [] })).dossier.news).toEqual([]);
  });

  it("drops a question the candidate would ask", async () => {
    const questions = [{ kind: "role", question: "How does your team review code?" }, ...aiBrief.questions];
    use(fakeModel("a", JSON.stringify({ ...aiBrief, questions })));
    expect((await run()).dossier.questions).toEqual(sampleResult.dossier.questions);
  });

  it("works out the score itself, whatever the AI says", async () => {
    use(fakeModel("a", JSON.stringify({ ...aiBrief, score: 10, match: { score: 10 } })));
    expect((await run()).dossier.match).toEqual(sampleResult.dossier.match);
  });

  it("sends made-up proof back with the reason", async () => {
    const madeUp = aiBrief.requirements?.map((r) => ({ ...r, proof: "Ran a bank for ten years" }));
    const a = fakeModel("a", JSON.stringify({ ...aiBrief, requirements: madeUp }), good);
    use(a);
    expect((await run()).run.attempts).toBe(2);
    expect(a.generate.mock.calls[1][0]).toContain("its proof isn't in the resume");
  });

  it("drops eligibility the job description never mentions", async () => {
    const eligibility = [...aiBrief.eligibility, "Must own a laptop"];
    use(fakeModel("a", JSON.stringify({ ...aiBrief, eligibility })));
    expect((await run()).dossier.eligibility).toEqual(aiBrief.eligibility);
  });

  it("has no resume match when there was no resume", async () => {
    use(fakeModel("a", JSON.stringify({ ...aiBriefNoResume, requirements: aiBrief.requirements })));
    expect((await run({ resumeText: null })).dossier.match).toBeNull();
  });
});

describe("a recording", () => {
  it("only goes to models that can listen", async () => {
    const deaf = { ...fakeModel("deaf", '{"transcript":"wrong"}'), hears: false };
    const listens = fakeModel("listens", '{"transcript":"I built it"}');
    use(deaf, listens);
    const audio = { mimeType: "audio/webm", data: "AAAA" };
    const { data, run: info } = await askModels("Write it down", z.object({ transcript: z.string() }), { audio });
    expect(data).toEqual({ transcript: "I built it" });
    expect(deaf.generate).not.toHaveBeenCalled();
    expect(listens.generate.mock.calls[0][3]).toBe(audio);
    expect(info.errors).toEqual([]);
  });
});

describe("company facts", () => {
  const wrong = { ...aiBrief, company: { ...aiBrief.company, size: { text: "About 900", source: 1 } } };

  it("asks once more, and says what the source doesn't say", async () => {
    const a = fakeModel("a", JSON.stringify(wrong), good);
    use(a);
    const { dossier, run: info } = await run();
    expect(a.generate.mock.calls[1][0]).toContain("company.size: source 1 doesn't say 900");
    expect(dossier.company).toEqual(sampleResult.dossier.company);
    expect(info).toMatchObject({ model: "a", attempts: 2, fellBack: false });
  });

  it("leaves the fact out when the AI doesn't put it right, and doesn't ask a third time", async () => {
    const a = fakeModel("a", JSON.stringify(wrong));
    use(a);
    const { dossier } = await run();
    expect(a.generate).toHaveBeenCalledTimes(2);
    expect(dossier.company).not.toHaveProperty("size");
    expect(dossier.company).toHaveProperty("owner");
  });

  it.each([["the second call fails", httpError(429)], ["the second answer isn't JSON", "Sorry"]])("keeps the first brief when %s", async (_name, second) => {
    const [a, b] = [fakeModel("a", JSON.stringify(wrong), second), fakeModel("b", good)];
    use(a, b);
    const { dossier, run: info } = await run();
    expect(info).toMatchObject({ model: "a", fellBack: false });
    expect(dossier.role).toBe(sampleResult.dossier.role);
    expect(dossier.company).not.toHaveProperty("size");
    expect(b.generate).not.toHaveBeenCalled();
  });
});

describe("a brief from a short description", () => {
  const shortBrief = (count: number) => JSON.stringify({ ...aiBrief, requirements: aiBrief.requirements?.slice(0, count), weakest: { requirement: "", prepare: "" } });

  it("may have one requirement, and is marked as a rough guide", async () => {
    use(fakeModel("a", shortBrief(1)));
    const { dossier, run: info } = await run({ short: true, jobDescription: "Role: Frontend Intern\n- Know React" });
    expect(info).toMatchObject({ model: "a", attempts: 1 });
    expect(dossier.short).toBe(true);
    expect(dossier.match?.requirements).toHaveLength(1);
    expect(dossier.role).toBe("Frontend Intern. What you told us: Know React.");
  });

  it("drops requirements they never mentioned, and never scores the job title", async () => {
    use(fakeModel("a", shortBrief(3)));
    const some = await run({ short: true, jobDescription: "Role: Frontend Intern\n- Know React" });
    expect(some.dossier.match?.requirements?.map((r) => r.requirement)).toEqual(["React"]);
    const none = await run({ short: true, jobDescription: "Role: React Developer\n" });
    expect(none.dossier.match).toBeNull();
    expect(none.dossier.role).toBe("React Developer. You didn't tell us anything else about the job.");
  });

  it("has no match score when they named no requirements", async () => {
    use(fakeModel("a", shortBrief(0)));
    expect((await run({ short: true })).dossier.match).toBeNull();
  });

  it("isn't allowed for a real job description", async () => {
    use(fakeModel("a", shortBrief(1), good));
    const { dossier, run: info } = await run();
    expect(info.attempts).toBe(2);
    expect(dossier).not.toHaveProperty("short");
  });

  it("is still marked when every model fails", async () => {
    use(fakeModel("a", httpError(500)));
    expect((await run({ short: true })).dossier.short).toBe(true);
  });
});
