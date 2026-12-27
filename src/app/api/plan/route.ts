import { createClient } from "@/lib/supabase/server";
import { isPlanMissing } from "@/lib/interview";
import { PlanRequestSchema } from "@/lib/schema";

/** POST /api/plan  (JSON: dossierId, and any of interviewAt, status, ready). Saves what changed on one brief. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const input = PlanRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({ error: input.error.issues[0]?.message ?? "Couldn't read that. Try again." }, { status: 400 });
  }
  const { dossierId, interviewAt, status, ready } = input.data;
  if (interviewAt === undefined && !status && !ready) return Response.json({ error: "Nothing to save." }, { status: 400 });

  // Fields that are undefined aren't sent. Row-level security means another user's brief is simply not found.
  const { data: saved, error } = await supabase
    .from("dossiers")
    .update({ interview_at: interviewAt, status, ready })
    .eq("id", dossierId)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("save plan failed:", error.message, isPlanMissing(error.code) ? "- has 002_interview.sql been run?" : "");
    return Response.json({ error: "Couldn't save that. Try again in a minute." }, { status: 503 });
  }
  if (!saved) return Response.json({ error: "Couldn't find that brief." }, { status: 404 });
  return Response.json({ ok: true });
}
