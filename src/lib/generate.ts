import type { z } from "zod";
import { roleInTheirWords, wasMentioned } from "./describe";
import { briefSchema, toJsonSchema, type AiBrief, type Dossier } from "./schema";
import { bestFacts, checkFacts, resultsHeadline } from "./company";
import { comesFrom, scoreMatch } from "./match";
import { buildPrompt, buildRetryPrompt } from "./prompt";
import { askedByCandidate } from "./questions";
import { MODELS, type Audio } from "./models";
import { templateDossier } from "./template";
import type { Source } from "./research";

const MAX_ATTEMPTS = 3; // first try + 2 retries per model
const BUSY_WAIT_MS = 2_000;
// The server is stopped after 2 minutes, so leave time for the search, the template and saving.
const TOTAL_MS = 90_000;
const MIN_CALL_MS = 5_000; // not worth asking with less time than this

/** How one trip through the fallback chain went. `model` is null when every model failed. */
type ChainRun = {
  model: string | null;
  attempts: number; // total model calls made, across all models
  latencyMs: number;
  fellBack: boolean; // true when the first model did not produce the answer
  errors: string[]; // what went wrong along the way, for the run log
};

export type RunInfo = Omit<ChainRun, "model"> & { model: string }; // a model name, or "template"

type Input = {
  company: string;
  jobDescription: string;
  resumeText: string | null;
  sources: Source[];
  short?: boolean; // only a few words about the job, and no real job description
};

/** The real reason a call failed. fetch only says "fetch failed" and hides the details in `cause`. */
function errorMessage(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  return err.cause instanceof Error ? `${err.message}: ${err.cause.message}` : err.message;
}

/** 503 means the model is busy right now, which often clears up in a moment. */
function isBusy(err: unknown): boolean {
  return (err as { status?: number } | null)?.status === 503;
}

/** Strip ```json fences some models add, then parse. */
function parseJson(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  return JSON.parse(cleaned);
}

/**
 * The fallback chain: two Gemini Flash-Lites -> Gemini Flash -> Groq. Asks for JSON that matches
 * `schema`; `data` is null if every model fails. Used for the brief, all practice and transcripts.
 *
 * If a model replies with bad JSON or the wrong shape, it gets up to 3 attempts, and the
 * problem goes into the next prompt. If the call itself fails (timeout, HTTP error, dropped
 * connection), there is no answer to correct, so skip straight to the next model. The one
 * exception is a 503 (busy): wait 2 seconds and try that model once more first.
 * `improve` may find something to correct in a good answer. The model gets one chance to put that right, and
 * the first answer is kept if the second one goes wrong.
 * The whole chain stops after 90 seconds.
 */
export async function askModels<T>(
  basePrompt: string,
  schema: z.ZodType<T>,
  { audio, improve }: { audio?: Audio; improve?: (data: T) => string | null } = {}, // audio: a recording to listen to
): Promise<{ data: T | null; run: ChainRun }> {
  const started = Date.now();
  const deadline = started + TOTAL_MS;
  const jsonSchema = toJsonSchema(schema);
  const errors: string[] = [];
  let attempts = 0;
  let firstModel = true;
  let spare: T | null = null; // a good answer that `improve` wanted to be better
  const answer = (data: T, model: string) => ({
    data,
    run: { model, attempts, latencyMs: Date.now() - started, fellBack: !firstModel, errors },
  });

  for (const model of MODELS) {
    if (audio && !model.hears) continue;
    if (!model.available()) {
      errors.push(`${model.name}: no API key`);
      firstModel = false;
      continue;
    }

    let prompt = basePrompt;
    let waited = false;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const timeLeft = deadline - Date.now();
      if (timeLeft < MIN_CALL_MS) {
        if (spare) return answer(spare, model.name);
        errors.push(`${model.name}: skipped, out of time`);
        break;
      }
      attempts++;

      let raw: string;
      try {
        raw = await model.generate(prompt, jsonSchema, AbortSignal.timeout(Math.min(model.timeoutMs, timeLeft)), audio);
      } catch (err) {
        errors.push(`${model.name} attempt ${attempt}: call failed (${errorMessage(err)})`);
        if (spare) return answer(spare, model.name);
        if (isBusy(err) && !waited && attempt < MAX_ATTEMPTS) {
          waited = true;
          await new Promise((resolve) => setTimeout(resolve, BUSY_WAIT_MS));
          continue; // busy, so give the same model one more chance
        }
        break; // no reply, so go to the next model
      }

      let json: unknown;
      try {
        json = parseJson(raw);
      } catch {
        errors.push(`${model.name} attempt ${attempt}: invalid JSON`);
        if (spare) return answer(spare, model.name);
        prompt = buildRetryPrompt(basePrompt, "Your answer was not valid JSON.");
        continue; // it replied, so ask the same model again
      }

      const parsed = schema.safeParse(json);
      if (parsed.success) {
        const wrong = spare || attempt === MAX_ATTEMPTS ? null : improve?.(parsed.data);
        if (!wrong) return answer(parsed.data, model.name);
        spare = parsed.data;
        errors.push(`${model.name} attempt ${attempt}: ${wrong.replaceAll("\n", "; ")}`);
        prompt = buildRetryPrompt(basePrompt, wrong);
        continue;
      }
      const problem = parsed.error.issues
        .slice(0, 8)
        .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("\n");
      errors.push(`${model.name} attempt ${attempt}: schema mismatch`);
      if (spare) return answer(spare, model.name);
      prompt = buildRetryPrompt(basePrompt, `The JSON did not match the schema:\n${problem}`);
    }
    firstModel = false;
  }

  return { data: null, run: { model: null, attempts, latencyMs: Date.now() - started, fellBack: true, errors } };
}

/** Makes the brief: the fallback chain, then the template if every model fails. */
export async function generateDossier(input: Input): Promise<{ dossier: Dossier; run: RunInfo }> {
  const factsOf = (brief: AiBrief) => checkFacts(brief.company, input.sources, input.company);
  let firstTry: ReturnType<typeof factsOf> | null = null;
  const { data, run } = await askModels(buildPrompt(input), briefSchema(input.resumeText, input.short), {
    improve(brief) {
      firstTry = factsOf(brief);
      const { problems } = firstTry;
      if (!problems.length) return null;
      return `These company facts aren't backed by their source. Use only names and numbers from one source, or leave the text empty:\n${problems.join("\n")}`;
    },
  });

  // Every model failed: a basic brief built from the research alone, so the user still gets something.
  if (!data) return { dossier: { ...templateDossier(input), ...(input.short ? { short: true } : {}) }, run: { ...run, model: "template" } };

  const { requirements: judged, weakest, ...brief } = data;
  // From a short description, keep only the requirements they really mentioned.
  const requirements = input.short ? judged?.filter((r) => wasMentioned(r.requirement, input.jobDescription)) : judged;
  const facts = factsOf(data);
  const dossier = {
    ...brief,
    // Leave out every company fact that its source doesn't back up.
    company: { ...resultsHeadline(input.sources), ...bestFacts(firstTry ?? facts, facts) },
    // Drop news that doesn't cite one of the recent news pages we found: it may be old or made up.
    news: data.news.filter((item) => input.sources.some((source) => source.n === item.source && source.kind === "news")),
    // Same for who can apply: only keep what the job description really says.
    eligibility: data.eligibility.filter((item) => comesFrom(item, input.jobDescription)),
    // The check above made sure at least 8 are left.
    questions: data.questions.map((q) => q.question).filter((q) => !askedByCandidate(q)),
    // The AI only judges each requirement. The score and gaps are worked out here.
    match: requirements?.length && input.resumeText ? scoreMatch(requirements, requirements.length === judged?.length ? weakest : undefined) : null,
    ...(input.short ? { short: true, role: roleInTheirWords(input.jobDescription) ?? brief.role } : {}),
  };
  return { dossier, run: { ...run, model: run.model ?? "template" } };
}
