import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/Header";
import { PageLoading } from "@/components/PageLoading";

async function HistoryList() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // No user_id filter needed: row-level security only ever returns this user's rows.
  const { data: dossiers, error } = await supabase
    .from("dossiers")
    .select("id, company, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) console.error("load history failed:", error.message);

  return (
    <>
      <Header email={user.email} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
        <h1 className="text-3xl font-semibold tracking-tight">Your briefs</h1>
        {error ? (
          <p className="mt-6 text-sm text-warn">We couldn&apos;t load your briefs. Try again in a minute.</p>
        ) : !dossiers?.length ? (
          <p className="mt-6 text-muted">
            No briefs yet. <Link href="/" className="text-accent">Make your first one.</Link>
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-rule rounded-lg border border-rule bg-sheet">
            {dossiers.map((d) => (
              <li key={d.id}>
                <Link href={`/dossier/${d.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-paper">
                  <span className="wrap-anywhere font-medium">{d.company}</span>
                  <span className="shrink-0 text-sm text-muted">
                    {new Date(d.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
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
