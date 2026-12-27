import { beforeEach, describe, expect, it, vi } from "vitest";

// Stand in for Google's library, so the test can see what we would have sent.
const generateContent = vi.fn(async (request: { model: string; config: object }) => ({ text: request.model }));
vi.mock("@google/genai", async (original) => ({
  ...(await original<typeof import("@google/genai")>()),
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

async function loadModels() {
  vi.stubEnv("GEMINI_MODEL", "");
  vi.resetModules();
  return (await import("./models")).MODELS;
}

beforeEach(() => {
  generateContent.mockClear();
});

describe("models", () => {
  it("are tried in this order: both Flash-Lites, Flash, then Groq", async () => {
    expect((await loadModels()).map((m) => m.name)).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-3.8-flash",
      "groq",
    ]);
  });

  it("gives the Flash-Lites 15 seconds and the others 30", async () => {
    expect((await loadModels()).map((m) => m.timeoutMs)).toEqual([15_000, 15_000, 30_000, 30_000]);
  });

  it("sends a recording next to the prompt, and never to Groq", async () => {
    const [lite, , , groq] = await loadModels();
    const audio = { mimeType: "audio/webm", data: "AAAA" };
    await lite.generate("Write it down", {}, AbortSignal.timeout(1000), audio);
    expect(generateContent.mock.calls[0][0]).toMatchObject({
      contents: [{ role: "user", parts: [{ inlineData: audio }, { text: "Write it down" }] }],
    });
    expect(groq.hears).toBe(false);
  });

  it("asks Flash to think less, and leaves Flash-Lite on its default", async () => {
    const [lite, , flash] = await loadModels();
    await flash.generate("prompt", {}, AbortSignal.timeout(1000));
    await lite.generate("prompt", {}, AbortSignal.timeout(1000));
    expect(generateContent.mock.calls[0][0]).toMatchObject({
      model: "gemini-3.8-flash",
      config: { thinkingConfig: { thinkingLevel: "LOW" } },
    });
    expect(generateContent.mock.calls[1][0].config).toMatchObject({ thinkingConfig: undefined });
  });
});
