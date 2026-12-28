import Link from "next/link";
import { nextUp } from "@/lib/departures";
import { loadBriefs } from "@/lib/load-briefs";
import { createClient } from "@/lib/supabase/server";
import { DepartureBoard, Departures } from "./Departures";
import { Moment } from "./Moment";

/** Under the box on the New brief page: the next three interviews, or an example of a pushback for new people. */
export async function NextUp() {
  const { board, failed } = await loadBriefs(await createClient(), 3);
  if (failed) return null; // the box above still works, and History says what is wrong
  const next = nextUp(board);

  if (!next.length) {
    return (
      <section aria-labelledby="example-title" className="mt-8">
        <h2 id="example-title" className="headline text-2xl sm:text-3xl">After your brief, practise with an interviewer who argues back</h2>
        <div className="hero hero-small mt-4 grid overflow-hidden rounded-xl border border-rule bg-sheet lg:grid-cols-2">
          <Moment />
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="next-title" className="mt-8">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id="next-title" className="headline text-2xl sm:text-3xl">{board.upcoming.length ? "Your next interviews" : "Your latest briefs"}</h2>
        <Link href="/history" className="text-link py-1">See all</Link>
      </div>
      <DepartureBoard>
        <Departures briefs={next} />
      </DepartureBoard>
    </section>
  );
}
