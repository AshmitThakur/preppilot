import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/Header";
import { DossierForm } from "@/components/DossierForm";
import { Landing } from "@/components/Landing";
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        <DossierForm />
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
