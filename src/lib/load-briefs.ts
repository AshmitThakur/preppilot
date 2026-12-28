import { sortBoard, type Board, type Departure } from "./departures";
import type { createClient } from "./supabase/server";

// Only parts of the saved brief are picked out, so the rest isn't loaded.
const BASIC = "id, company, created_at, score:content->match->score, questions:content->questions";
const PLANNED = `${BASIC}, interview_at, status, ready`;

/** The next interviews and the newest briefs, up to `limit` of each, sorted for the departures board. */
export async function loadBriefs(supabase: Awaited<ReturnType<typeof createClient>>, limit = 50): Promise<{ board: Board; failed: boolean }> {
  // No user_id filter needed: row-level security only ever returns this user's rows.
  const newest = (columns: string) =>
    supabase.from("dossiers").select(columns).order("created_at", { ascending: false }).limit(limit).returns<Departure[]>();

  const now = Date.now();
  const [soon, all] = await Promise.all([
    supabase
      .from("dossiers")
      .select(PLANNED)
      .gte("interview_at", new Date(now).toISOString())
      .neq("status", "closed")
      .order("interview_at")
      .limit(limit)
      .returns<Departure[]>(),
    newest(PLANNED),
  ]);
  if (!soon.error && !all.error) {
    const ids = new Set(soon.data.map((d) => d.id));
    return { board: sortBoard([...soon.data, ...all.data.filter((d) => !ids.has(d.id))], now), failed: false };
  }

  const basic = await newest(BASIC);
  console.error("load briefs failed:", (soon.error ?? all.error)?.message, basic.error ? "" : "- has 002_interview.sql been run?");
  return { board: sortBoard(basic.data ?? [], now), failed: !!basic.error };
}
