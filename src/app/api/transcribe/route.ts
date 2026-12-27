import { z } from "zod";
import { geminiAudioType, MAX_AUDIO_BYTES } from "@/lib/audio";
import { askModels } from "@/lib/generate";
import { withinLimit } from "@/lib/limit";
import { TRANSCRIBE_JOB_PROMPT, TRANSCRIBE_PROMPT } from "@/lib/prompt";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 120;

const TranscriptSchema = z.object({ transcript: z.string().describe("Exactly what was said. Empty if nobody speaks") });

/**
 * POST /api/transcribe  (multipart form: audio, about?)
 * Turns one spoken answer, or a description of a job, into text. The recording is passed on to Gemini and never written anywhere by us.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const mimeType = audio instanceof File ? geminiAudioType(audio.type) : null;
  if (!(audio instanceof File) || !audio.size || !mimeType) {
    return Response.json({ error: "Couldn't read that recording. Try again, or type instead." }, { status: 400 });
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return Response.json({ error: "That recording is too long. Make it shorter, or type instead." }, { status: 413 });
  }

  if (!(await withinLimit(supabase, "voice"))) {
    return Response.json({ error: "You've made 40 recordings this hour. You can still type, or try again later." }, { status: 429 });
  }

  const data = Buffer.from(await audio.arrayBuffer()).toString("base64");
  const { data: heard, run } = await askModels(form?.get("about") === "job" ? TRANSCRIBE_JOB_PROMPT : TRANSCRIBE_PROMPT, TranscriptSchema, { audio: { mimeType, data } });
  if (run.errors.length) console.warn("model problems:", run.errors);

  if (!heard) {
    return Response.json({ error: "Couldn't turn that into text right now. Try again in a minute, or type instead." }, { status: 503 });
  }
  return Response.json({ transcript: heard.transcript.trim() });
}
