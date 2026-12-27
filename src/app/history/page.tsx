import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatDate } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/Header";
import { PageLoading } from "@/components/PageLoading";

async function HistoryList() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // The score is picked out of the saved brief, so the rest of the brief isn't loaded.
  // No user_id filter needed: row-level security only ever returns this user's rows.
  const { data: dossiers, error } = await supabase
    .from("dossiers")
    .select("id, company, created_at, score:content->match->score")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) console.error("load history failed:", error.message);

  return (
    <>
      <Header email={user.email} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:py-12">
        <h1 className="headline text-4xl sm:text-5xl">Your briefs</h1>
        {error ? (
          <p className="problem mt-6">We couldn&apos;t load your briefs. Try again in a minute.</p>
        ) : !dossiers?.length ? (
          <div className="mt-6">
            <p className="text-xl">Nothing here yet. Your briefs are saved here once you make one.</p>
            <Link href="/" className="btn-main mt-6">Make a brief</Link>
          </div>
        ) : (
          // A departure list: when, where and how well it matches. Dark in both themes, like the board.
          <ul className="night mt-8 divide-y divide-rule overflow-hidden rounded-xl border border-rule bg-paper text-ink">
            {dossiers.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/dossier/${d.id}`}
                  className="wrap-anywhere flex flex-wrap items-baseline gap-x-6 px-4 py-4 -outline-offset-4 hover:bg-sheet sm:flex-nowrap sm:px-6"
                >
                  <span className="w-full font-mono text-sm text-muted sm:w-32 sm:shrink-0">
                    {formatDate(new Date(d.created_at), "short")}
                  </span>
                  <span className="headline min-w-0 flex-1 text-2xl text-ink">{d.company}</span>
                  <span className="shrink-0 font-mono text-sm text-muted">
                    {typeof d.score === "number" ? (
                      <>
                        <span className="text-xl font-bold text-mark">{d.score}</span>/10
                        <span className="sr-only sm:not-sr-only"> match</span>
                      </>
                    ) : (
                      "No score"
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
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
