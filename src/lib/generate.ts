import { DossierSchema, type Dossier } from "./schema";
import { buildPrompt, buildRetryPrompt } from "./prompt";
import { MODELS, OutageError } from "./models";
import { templateDossier } from "./template";
import type { Source } from "./research";

const TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 3; // first try + 2 retries per model

export type RunInfo = {
  model: "gemini" | "groq" | "template";
  attempts: number; // total model calls made, across all models
  latencyMs: number;
  fellBack: boolean; // true when the first model did not produce the answer
  errors: string[]; // what went wrong along the way, for the run log
};

type Input = {
  company: string;
  jobDescription: string;
  resumeText: string | null;
  sources: Source[];
};

/** Is this error a provider outage (skip to next model) rather than a bad answer (retry)? */
function isOutage(err: unknown): boolean {
  if (err instanceof OutageError) return true;
  if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) return true;
  // Any HTTP error from the provider (bad key, rate limit, bad request, server down):
  // sending the same request again won't fix it, so move on to the next model.
  const status = (err as { status?: number })?.status;
  return typeof status === "number" && status >= 400;
}

/** Strip ```json fences some models add, then parse. */
function parseJson(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  return JSON.parse(cleaned);
}

/**
 * The fallback chain: Gemini -> Groq -> template.
 * Each model gets up to 3 attempts; a failed attempt's error goes into the next prompt.
 * A provider outage (timeout, 429, 5xx, bad key) skips straight to the next model.
 */
export async function generateDossier(input: Input): Promise<{ dossier: Dossier; run: RunInfo }> {
  const started = Date.now();
  const basePrompt = buildPrompt(input);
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
      try {
        const raw = await model.generate(prompt, AbortSignal.timeout(TIMEOUT_MS));
        const parsed = DossierSchema.safeParse(parseJson(raw));
        if (parsed.success) {
          // Without a resume there is nothing to match against, whatever the model said.
          const dossier = input.resumeText ? parsed.data : { ...parsed.data, match: null };
          return {
            dossier,
            run: { model: model.name, attempts, latencyMs: Date.now() - started, fellBack: !firstModel, errors },
          };
        }
        const problem = parsed.error.issues
          .slice(0, 8)
          .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
          .join("\n");
        errors.push(`${model.name} attempt ${attempt}: schema mismatch`);
        prompt = buildRetryPrompt(basePrompt, `The JSON did not match the schema:\n${problem}`);
      } catch (err) {
        if (isOutage(err)) {
          errors.push(`${model.name}: outage (${err instanceof Error ? err.message : "unknown"})`);
          break; // next model
        }
        errors.push(`${model.name} attempt ${attempt}: ${err instanceof SyntaxError ? "invalid JSON" : String(err)}`);
        prompt = buildRetryPrompt(basePrompt, "Your answer was not valid JSON.");
      }
    }
    firstModel = false;
  }

  // Every model failed: a basic brief built from the research alone, so the user still gets something.
  return {
    dossier: templateDossier(input),
    run: { model: "template", attempts, latencyMs: Date.now() - started, fellBack: true, errors },
  };
}
