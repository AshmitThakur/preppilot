import { askModels } from "@/lib/generate";
import { withinLimit } from "@/lib/limit";
import { buildFollowUpPrompt, buildScorecardPrompt } from "@/lib/prompt";
import { followUpSchema, PushbackRequestSchema, ROUNDS, scorecardSchema } from "@/lib/pushback";
import type { Dossier } from "@/lib/schema";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 120;

/**
 * POST /api/pushback  (JSON: dossierId, questionIndex, answer, rounds)
 * With fewer than 2 finished rounds it gives the next follow-up, and after that the scorecard. Nothing is saved.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body) return Response.json({ error: "Couldn't read your answer. Reload the page and try again." }, { status: 400 });
  const input = PushbackRequestSchema.safeParse(body);
  if (!input.success) {
    return Response.json({ error: input.error.issues[0]?.message ?? "Check your answer." }, { status: 400 });
  }
  const { dossierId, questionIndex, answer, rounds } = input.data;

  // Read the question from the saved brief instead of trusting the browser to send it.
  // Row-level security means another user's brief is simply not found.
  const { data: saved } = await supabase.from("dossiers").select("company, content").eq("id", dossierId).maybeSingle();
  const dossier = saved?.content as Dossier | undefined;
  const question = dossier?.questions[questionIndex];
  if (!saved || !dossier || !question) return Response.json({ error: "Couldn't find that question." }, { status: 404 });

  if (!(await withinLimit(supabase, "pushback"))) {
    return Response.json({ error: "You've done 10 pushback practices this hour. Take a break and try again later." }, { status: 429 });
  }

  const talk = { company: saved.company as string, role: dossier.role, question, answer, rounds };
  // Every quote is checked against these, so the AI can't put words in their mouth.
  const said = [answer, ...rounds.map((r) => r.reply)];

  const { data, run } =
    rounds.length < ROUNDS
      ? await askModels(buildFollowUpPrompt(talk), followUpSchema(said, rounds.map((r) => r.followUp)))
      : await askModels(buildScorecardPrompt(talk), scorecardSchema(said));
  if (run.errors.length) console.warn("model problems:", run.errors);

  if (!data) return Response.json({ error: "Couldn't answer right now. Your words are still here, so try again in a minute." }, { status: 503 });
  return Response.json(rounds.length < ROUNDS ? { followUp: data } : { scorecard: data });
}
