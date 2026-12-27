import { createClient } from "@/lib/supabase/server";
import { isPlanMissing, type NewsUpdate } from "@/lib/interview";
import { withinLimit } from "@/lib/limit";
import { findUpdates, type Source } from "@/lib/research";
import { UpdatesRequestSchema } from "@/lib/schema";

const MAX_UPDATES = 20;

/**
 * POST /api/updates  (JSON: dossierId)
 * Searches the news again and saves the stories this brief doesn't have yet. No AI is used.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const input = UpdatesRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Couldn't find that brief." }, { status: 400 });

  // Row-level security means another user's brief is simply not found.
  const { data: brief, error } = await supabase
    .from("dossiers")
    .select("company, sources, updates, created_at")
    .eq("id", input.data.dossierId)
    .maybeSingle();
  if (error) {
    console.error("load for updates failed:", error.message, isPlanMissing(error.code) ? "- has 002_interview.sql been run?" : "");
    return Response.json({ error: "Couldn't check right now. Try again in a minute." }, { status: 503 });
  }
  if (!brief) return Response.json({ error: "Couldn't find that brief." }, { status: 404 });

  if (!(await withinLimit(supabase, "updates"))) {
    return Response.json({ error: "You've checked 10 times this hour. Try again later." }, { status: 429 });
  }

  const before = brief.updates as NewsUpdate[];
  let found: NewsUpdate[];
  try {
    found = await findUpdates(brief.company, [...(brief.sources as Source[]), ...before], brief.created_at);
  } catch (err) {
    console.error("news search failed:", err instanceof Error ? err.message : err);
    return Response.json({ error: "The news search didn't answer. Try again in a minute." }, { status: 503 });
  }

  const updates = [...found, ...before].slice(0, MAX_UPDATES);
  const checkedAt = new Date().toISOString();
  const { error: saveError } = await supabase
    .from("dossiers")
    .update({ updates, checked_at: checkedAt })
    .eq("id", input.data.dossierId);
  if (saveError) console.error("save updates failed:", saveError.message); // still worth showing
  return Response.json({ updates, found: found.length, checkedAt });
}
