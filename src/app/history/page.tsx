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
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dossiers.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/dossier/${d.id}`}
                  className="wrap-anywhere flex h-full flex-col justify-between gap-6 rounded-lg border border-field bg-sheet p-5 hover:border-ink"
                >
                  <span className="headline text-2xl">{d.company}</span>
                  <span className="flex items-baseline justify-between gap-4 text-muted">
                    <span>{formatDate(new Date(d.created_at), "short")}</span>
                    {typeof d.score === "number" ? (
                      <span>
                        <span className="text-xl font-bold text-ink">{d.score}</span>/10 match
                      </span>
                    ) : (
                      <span>No match score</span>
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
