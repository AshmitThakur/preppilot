import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatDate } from "@/lib/date";
import { formatDateTime, STATUS_NAME, type InterviewStatus } from "@/lib/interview";
import { createClient } from "@/lib/supabase/server";
import { Countdown } from "@/components/Countdown";
import { Header } from "@/components/Header";
import { PageLoading } from "@/components/PageLoading";
import { ReadyCount } from "@/components/ReadyCount";

// Only parts of the saved brief are picked out, so the rest isn't loaded.
const BASIC = "id, company, created_at, score:content->match->score, questions:content->questions";
const PLANNED = `${BASIC}, interview_at, status, ready`;

type Brief = {
  id: string;
  company: string;
  created_at: string;
  score: number | null;
  questions: string[];
  // These three are missing until 002_interview.sql has been run.
  interview_at?: string | null;
  status?: InterviewStatus;
  ready?: number[];
};

/** Upcoming interviews, soonest first, then the 50 newest of the other briefs. */
async function loadBriefs(supabase: Awaited<ReturnType<typeof createClient>>) {
  // No user_id filter needed: row-level security only ever returns this user's rows.
  const newest = (columns: string) =>
    supabase.from("dossiers").select(columns).order("created_at", { ascending: false }).limit(50).returns<Brief[]>();

  const [soon, all] = await Promise.all([
    supabase
      .from("dossiers")
      .select(PLANNED)
      .gte("interview_at", new Date().toISOString())
      .neq("status", "closed")
      .order("interview_at")
      .limit(50)
      .returns<Brief[]>(),
    newest(PLANNED),
  ]);
  if (!soon.error && !all.error) {
    const ids = new Set(soon.data.map((d) => d.id));
    return { upcoming: soon.data, others: all.data.filter((d) => !ids.has(d.id)), error: null };
  }

  const basic = await newest(BASIC);
  console.error("load history failed:", (soon.error ?? all.error)?.message, basic.error ? "" : "- has 002_interview.sql been run?");
  return { upcoming: [], others: basic.data ?? [], error: basic.error };
}

/** A departure list: when, where, how ready you are and how well it matches. Dark in both themes, like the board. */
function BriefList({ title, briefs, countDown }: { title?: string; briefs: Brief[]; countDown?: boolean }) {
  return (
    <section className="mt-8">
      {title ? <h2 className="headline text-2xl">{title}</h2> : null}
      <ul className="night mt-3 divide-y divide-rule overflow-hidden rounded-xl border border-rule bg-paper text-ink">
        {briefs.map((d) => (
          <li key={d.id}>
            <Link
              href={`/dossier/${d.id}`}
              className="wrap-anywhere block px-4 py-4 -outline-offset-4 hover:bg-sheet sm:flex sm:items-baseline sm:gap-6 sm:px-6"
            >
              <span className="block font-mono text-sm text-muted sm:w-52 sm:shrink-0">
                {d.interview_at ? (
                  <>
                    {formatDateTime(d.interview_at)}
                    {countDown ? (
                      <span className="ml-3 text-mark sm:ml-0 sm:block">
                        <Countdown at={d.interview_at} />
                      </span>
                    ) : null}
                  </>
                ) : (
                  `Made ${formatDate(new Date(d.created_at), "short")}`
                )}
              </span>
              <span className="headline mt-1 block min-w-0 flex-1 text-2xl text-ink sm:mt-0">{d.company}</span>
              <span className="mt-1 flex flex-wrap items-baseline gap-x-6 font-mono text-sm text-muted sm:mt-0 sm:shrink-0">
                {d.status ? <span className="sm:w-28">{STATUS_NAME[d.status]}</span> : null}
                <span className="sm:w-32">
                  <ReadyCount briefId={d.id} questions={d.questions} savedReady={d.ready} />
                </span>
                <span className="sm:w-28 sm:text-right">
                  {typeof d.score === "number" ? (
                    <>
                      <span className="text-xl font-bold text-mark">{d.score}</span>/10 match
                    </>
                  ) : (
                    "No score"
                  )}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function HistoryList() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { upcoming, others, error } = await loadBriefs(supabase);

  return (
    <>
      <Header email={user.email} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:py-12">
        <h1 className="headline text-4xl sm:text-5xl">Your briefs</h1>
        {error ? (
          <p className="problem mt-6">We couldn&apos;t load your briefs. Try again in a minute.</p>
        ) : !upcoming.length && !others.length ? (
          <div className="mt-6">
            <p className="text-xl">Nothing here yet. Your briefs are saved here once you make one.</p>
            <Link href="/" className="btn-main mt-6">Make a brief</Link>
          </div>
        ) : (
          <>
            {upcoming.length ? <BriefList title="Upcoming interviews" briefs={upcoming} countDown /> : null}
            {others.length ? <BriefList title={upcoming.length ? "Other briefs" : undefined} briefs={others} /> : null}
          </>
        )}
      </main>
    </>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <HistoryList />
    </Suspense>
  );
}
