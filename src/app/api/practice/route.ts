import { createClient } from "@/lib/supabase/server";
import { FeedbackSchema, PracticeRequestSchema, type Dossier } from "@/lib/schema";
import { buildFeedbackPrompt } from "@/lib/prompt";
import { askModels } from "@/lib/generate";
import { withinLimit } from "@/lib/limit";

export const maxDuration = 120;

/**
 * POST /api/practice  (JSON: dossierId, questionIndex, answer)
 * Gives feedback on one practice answer. Nothing is saved.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body) return Response.json({ error: "Couldn't read your answer. Reload the page and try again." }, { status: 400 });
  const input = PracticeRequestSchema.safeParse(body);
  if (!input.success) {
    return Response.json({ error: input.error.issues[0]?.message ?? "Check your answer." }, { status: 400 });
  }
  const { dossierId, questionIndex, answer } = input.data;

  // Read the question from the saved brief instead of trusting the browser to send it.
  // Row-level security means another user's brief is simply not found.
  const { data: saved } = await supabase
    .from("dossiers")
    .select("company, content")
    .eq("id", dossierId)
    .maybeSingle();
  const dossier = saved?.content as Dossier | undefined;
  const question = dossier?.questions[questionIndex];
  if (!saved || !dossier || !question) {
    return Response.json({ error: "Couldn't find that question." }, { status: 404 });
  }

  if (!(await withinLimit(supabase, "practice"))) {
    return Response.json({ error: "You've checked 30 answers this hour. Take a break and try again later." }, { status: 429 });
  }

  const prompt = buildFeedbackPrompt({ company: saved.company, role: dossier.role, question, answer });
  const { data: feedback, run } = await askModels(prompt, FeedbackSchema);
  if (run.errors.length) console.warn("model problems:", run.errors);

  // Made-up feedback would be worse than none, so there is no template here.
  if (!feedback) {
    return Response.json({ error: "Couldn't check your answer right now. Try again in a minute." }, { status: 503 });
  }
  return Response.json({ feedback });
}
