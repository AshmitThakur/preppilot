import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loadBriefs } from "@/lib/load-briefs";
import { createClient } from "@/lib/supabase/server";
import { DepartureBoard, Departures, Flaps } from "@/components/Departures";
import { Header } from "@/components/Header";
import { PageLoading } from "@/components/PageLoading";
import { OnSign, Sign } from "@/components/Sign";

/** One departures board with everything on it: the next interview at the top, and the ones that are over at the end. */
async function HistoryBoard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { board, failed } = await loadBriefs(supabase);
  const groups = [
    { title: "Coming up", briefs: board.upcoming },
    { title: "No date yet", briefs: board.undated },
    { title: "Past", briefs: board.past, over: true },
  ].filter(({ briefs }) => briefs.length);

  return (
    <>
      <Header email={user.email} />
      <main className="flex-1 pb-14">
        <Sign tuck className="pt-8 sm:pt-12">
          <h1 className="headline text-[2.75rem] sm:text-7xl">Your interviews</h1>
        </Sign>
        <OnSign>
          <DepartureBoard onSign>
            {groups.length ? (
              groups.map(({ title, briefs, over }) => (
                <section key={title} aria-label={title} className="border-rule not-first:border-t">
                  <h2 className="bg-sheet px-4 py-2 font-mono text-sm font-bold sm:px-6">{title}</h2>
                  <Departures briefs={briefs} over={over} />
                </section>
              ))
            ) : (
              <div className="px-5 py-10 sm:px-10 sm:py-14">
                <Flaps name={failed ? "Board is down" : "Nothing yet"} />
                <p className="mt-6 text-lg">
                  {failed ? "We couldn't load your interviews. They are still saved. Try again in a minute." : "Every brief you make goes up on this board, with the next interview at the top."}
                </p>
                {failed ? null : <Link href="/" className="btn-main mt-6">Make a brief</Link>}
              </div>
            )}
          </DepartureBoard>
        </OnSign>
      </main>
    </>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <HistoryBoard />
    </Suspense>
  );
}
