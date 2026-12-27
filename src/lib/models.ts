import { GoogleGenAI } from "@google/genai";

/** A model that takes a prompt and returns raw text (expected to be JSON). */
export type Model = {
  name: "gemini" | "groq";
  available: () => boolean;
  generate: (prompt: string, jsonSchema: Record<string, unknown>, signal: AbortSignal) => Promise<string>;
};

export const gemini: Model = {
  name: "gemini",
  available: () => Boolean(process.env.GEMINI_API_KEY),
  async generate(prompt, jsonSchema, signal) {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const res = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
        temperature: 0.4,
        abortSignal: signal,
      },
    });
    return res.text ?? "";
  },
};

export const groq: Model = {
  name: "groq",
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
    if (!res.ok) throw new OutageError(`Groq ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? "";
  },
};

/** The order the fallback chain tries models in. */
export const MODELS: Model[] = [gemini, groq];

/** Thrown when a provider is down or rate-limited: retrying it won't help, move to the next model. */
export class OutageError extends Error {}
