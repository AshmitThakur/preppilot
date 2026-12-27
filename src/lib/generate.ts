import type { z } from "zod";
import { DossierSchema, toJsonSchema, type Dossier } from "./schema";
import { buildPrompt, buildRetryPrompt } from "./prompt";
import { MODELS, type Model } from "./models";
import { templateDossier } from "./template";
import type { Source } from "./research";

const TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 3; // first try + 2 retries per model

/** How one trip through the fallback chain went. `model` is null when every model failed. */
type ChainRun = {
  model: Model["name"] | null;
  attempts: number; // total model calls made, across all models
  latencyMs: number;
  fellBack: boolean; // true when the first model did not produce the answer
  errors: string[]; // what went wrong along the way, for the run log
};

export type RunInfo = Omit<ChainRun, "model"> & { model: Model["name"] | "template" };

type Input = {
  company: string;
  jobDescription: string;
  resumeText: string | null;
  sources: Source[];
};

/** The real reason a call failed. fetch only says "fetch failed" and hides the details in `cause`. */
function errorMessage(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  return err.cause instanceof Error ? `${err.message}: ${err.cause.message}` : err.message;
}

/** Strip ```json fences some models add, then parse. */
function parseJson(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  return JSON.parse(cleaned);
}

/**
 * The fallback chain: Gemini -> Groq. Asks for JSON that matches `schema`; `data` is null if
 * every model fails. Used for both the brief and the practice feedback.
 *
 * If a model replies with bad JSON or the wrong shape, it gets up to 3 attempts, and the
 * problem goes into the next prompt. If the call itself fails (timeout, HTTP error, dropped
 * connection), there is no answer to correct, so skip straight to the next model.
 */
export async function askModels<T>(
  basePrompt: string,
  schema: z.ZodType<T>,
): Promise<{ data: T | null; run: ChainRun }> {
  const started = Date.now();
  const jsonSchema = toJsonSchema(schema);
  const errors: string[] = [];
  let attempts = 0;
  let firstModel = true;

  for (const model of MODELS) {
    if (!model.available()) {
      errors.push(`${model.name}: no API key`);
      firstModel = false;
      continue;
    }

    let prompt = basePrompt;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      attempts++;

      let raw: string;
      try {
        raw = await model.generate(prompt, jsonSchema, AbortSignal.timeout(TIMEOUT_MS));
      } catch (err) {
        errors.push(`${model.name} attempt ${attempt}: call failed (${errorMessage(err)})`);
        break; // no reply, so go to the next model
      }

      let json: unknown;
      try {
        json = parseJson(raw);
      } catch {
        errors.push(`${model.name} attempt ${attempt}: invalid JSON`);
        prompt = buildRetryPrompt(basePrompt, "Your answer was not valid JSON.");
        continue; // it replied, so ask the same model again
      }

      const parsed = schema.safeParse(json);
      if (parsed.success) {
        return {
          data: parsed.data,
          run: { model: model.name, attempts, latencyMs: Date.now() - started, fellBack: !firstModel, errors },
        };
      }
      const problem = parsed.error.issues
        .slice(0, 8)
        .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("\n");
      errors.push(`${model.name} attempt ${attempt}: schema mismatch`);
      prompt = buildRetryPrompt(basePrompt, `The JSON did not match the schema:\n${problem}`);
    }
    firstModel = false;
  }

  return { data: null, run: { model: null, attempts, latencyMs: Date.now() - started, fellBack: true, errors } };
}

/** Makes the brief: Gemini -> Groq -> template. */
export async function generateDossier(input: Input): Promise<{ dossier: Dossier; run: RunInfo }> {
  const { data, run } = await askModels(buildPrompt(input), DossierSchema);

  // Every model failed: a basic brief built from the research alone, so the user still gets something.
  if (!data) return { dossier: templateDossier(input), run: { ...run, model: "template" } };

  // Without a resume there is nothing to match against, whatever the model said.
  const dossier = input.resumeText ? data : { ...data, match: null };
  return { dossier, run: { ...run, model: run.model ?? "template" } };
}
