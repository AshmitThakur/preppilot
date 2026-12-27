import { GoogleGenAI, ThinkingLevel } from "@google/genai";

/** A model that takes a prompt and returns raw text (expected to be JSON). */
export type Model = {
  name: string; // saved in the run log
  timeoutMs: number; // how long to wait for an answer before trying the next model
  hears: boolean; // can listen to a recording
  available: () => boolean;
  generate: (prompt: string, jsonSchema: Record<string, unknown>, signal: AbortSignal, audio?: Audio) => Promise<string>;
};

/** A recording, as base64 text. */
export type Audio = { mimeType: string; data: string };

// The Flash-Lite models usually answer in a few seconds, so if one takes longer than this, something is wrong.
const FAST_TIMEOUT_MS = 15_000;
// The others are slower, and there is less left to fall back on, so they get more time.
const BACKUP_TIMEOUT_MS = 30_000;

/** All Gemini models use the same key. Without a thinking level, Google picks the model's default. */
const gemini = (name: string, timeoutMs: number, thinkingLevel?: ThinkingLevel): Model => ({
  name,
  timeoutMs,
  hears: true,
  available: () => Boolean(process.env.GEMINI_API_KEY),
  async generate(prompt, jsonSchema, signal, audio) {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const res = await ai.models.generateContent({
      model: name,
      contents: audio ? [{ role: "user", parts: [{ inlineData: audio }, { text: prompt }] }] : prompt,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
        thinkingConfig: thinkingLevel && { thinkingLevel },
        abortSignal: signal,
      },
    });
    return res.text ?? "";
  },
});

export const groq: Model = {
  name: "groq",
  timeoutMs: BACKUP_TIMEOUT_MS,
  hears: false,
  available: () => Boolean(process.env.GROQ_API_KEY),
  async generate(prompt, _jsonSchema, signal) {
    // The prompt already contains the JSON Schema, so it isn't sent separately here.
    // Groq speaks the OpenAI chat-completions format, so plain fetch is enough.
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.4,
      }),
      signal,
    });
    if (!res.ok) throw new OutageError(`Groq ${res.status}`, res.status);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? "";
  },
};

/**
 * The order the fallback chain tries models in. Flash-Lite is first because it is fast: gemini-3.8-flash kept
 * running out of time on real briefs, and the free tier only allows it 20 requests a day.
 * The older Flash-Lite is just as fast and has its own allowance, so it steps in when the first one is busy.
 * Google may retire it from 7 May 2027. After that, take it out or put its replacement here.
 * Low is the least thinking gemini-3.8-flash allows (its default is medium). Flash-Lite already defaults to minimal.
 */
export const MODELS: Model[] = [
  gemini("gemini-3.5-flash-lite", FAST_TIMEOUT_MS),
  gemini("gemini-3.1-flash-lite", FAST_TIMEOUT_MS),
  gemini(process.env.GEMINI_MODEL || "gemini-3.8-flash", BACKUP_TIMEOUT_MS, ThinkingLevel.LOW),
  groq,
];

/** Thrown when Groq answers with an HTTP error. Gemini's own errors carry a `status` too. */
export class OutageError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
