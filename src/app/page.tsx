import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/Header";
import { Landing } from "@/components/Landing";
import { NewBrief } from "@/components/NewBrief";
import { NextUp } from "@/components/NextUp";
import { PageLoading } from "@/components/PageLoading";

// Reading the login cookie happens at request time, so it sits inside <Suspense>
// (Next.js 16 with Cache Components streams it in after the static shell).
async function LandingOrForm() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return <Landing />;

  return (
    <>
      <Header email={user.email} />
      <main className="flex-1">
        {/* The box can be used right away. The interviews under it come a moment later. */}
        <NewBrief below={<Suspense fallback={null}><NextUp /></Suspense>} />
      </main>
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LandingOrForm />
    </Suspense>
  );
}
