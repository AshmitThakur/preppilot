import type { SupabaseClient } from "@supabase/supabase-js";

/** Shared by the form and the server. */
export const MAX_RESUME_BYTES = 4 * 1024 * 1024; // 4 MB

/** How many times one person can use the AI, or search for news, in an hour. */
// One pushback practice is 3 requests, and up to 3 recordings.
const PER_HOUR = { brief: 10, practice: 30, updates: 10, voice: 40, pushback: 30, describe: 20, jobPost: 10 };

/**
 * Notes this request in the runs table, then says whether the person is still within the limit.
 * The note is saved before the AI is called, so many requests sent at once can't all get through.
 * People can't cheat by deleting notes: the database only lets them add and read their own rows.
 */
export async function withinLimit(supabase: SupabaseClient, kind: keyof typeof PER_HOUR): Promise<boolean> {
  const model = `request:${kind}`;
  const anHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  async function used() {
    const { count, error } = await supabase
      .from("runs")
      .select("id", { count: "exact", head: true })
      .eq("model", model)
      .gte("created_at", anHourAgo);
    if (error) console.error("usage check failed:", error.message);
    return count ?? 0;
  }

  if ((await used()) >= PER_HOUR[kind]) return false;
  const { error } = await supabase.from("runs").insert({ model, attempts: 0, latency_ms: 0 });
  if (error) console.error("usage note failed:", error.message);
  return (await used()) <= PER_HOUR[kind];
}
