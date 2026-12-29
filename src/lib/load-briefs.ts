import type { Company, OldCompany } from "./company";
import { sortBoard, type Board, type Departure } from "./departures";
import { companySite } from "./logo";
import type { createClient } from "./supabase/server";

const MAX_SOURCES = 20; // the most research.ts can find
const urls = Array.from({ length: MAX_SOURCES }, (_, i) => `url${i}` as const);

// Only parts of the saved brief are picked out, so the rest isn't loaded. The second line is for finding the logo:
// of the sources it only takes the addresses, because their texts are long.
const BASIC = `id, company, created_at, score:content->match->score, questions:content->questions,
  post:job_description, facts:content->company, news:content->news, ${urls.map((name, i) => `${name}:sources->${i}->>url`).join(", ")}`;
const PLANNED = `${BASIC}, interview_at, status, ready`;

type Row = Departure & { post: string | null; facts: Company | OldCompany | null; news: { source: number }[] | null } & Record<`url${number}`, string | null>;

/** Works out the website for the logo, and leaves behind what was only loaded for that. */
function toDeparture(row: Row): Departure {
  const { id, company, created_at, score, questions, interview_at, status, ready, post, facts, news } = row;
  const sources = urls.flatMap((name, i) => (row[name] ? [{ n: i + 1, url: row[name] }] : []));
  return { id, company, created_at, score, questions, interview_at, status, ready, site: companySite({ company, post, sources, facts, news }) };
}

/** The next interviews and the newest briefs, up to `limit` of each, sorted for the departures board. */
export async function loadBriefs(supabase: Awaited<ReturnType<typeof createClient>>, limit = 50): Promise<{ board: Board; failed: boolean }> {
  // No user_id filter needed: row-level security only ever returns this user's rows.
  const newest = (columns: string) =>
    supabase.from("dossiers").select(columns).order("created_at", { ascending: false }).limit(limit).returns<Row[]>();

  const now = Date.now();
  const [soon, all] = await Promise.all([
    supabase
      .from("dossiers")
      .select(PLANNED)
      .gte("interview_at", new Date(now).toISOString())
      .neq("status", "closed")
      .order("interview_at")
      .limit(limit)
      .returns<Row[]>(),
    newest(PLANNED),
  ]);
  if (!soon.error && !all.error) {
    const ids = new Set(soon.data.map((d) => d.id));
    return { board: sortBoard([...soon.data, ...all.data.filter((d) => !ids.has(d.id))].map(toDeparture), now), failed: false };
  }

  const basic = await newest(BASIC);
  console.error("load briefs failed:", (soon.error ?? all.error)?.message, basic.error ? "" : "- has 002_interview.sql been run?");
  return { board: sortBoard((basic.data ?? []).map(toDeparture), now), failed: !!basic.error };
}
