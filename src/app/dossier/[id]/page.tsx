import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/Header";
import { DossierView } from "@/components/DossierView";
import { PageLoading } from "@/components/PageLoading";
import type { DossierResult } from "@/lib/types";

async function SavedDossier({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Another user's id returns nothing here: row-level security hides the row entirely.
  const { data } = await supabase
    .from("dossiers")
    .select("id, company, content, sources, notes, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();

  const result: DossierResult = {
    id: data.id,
    company: data.company,
    dossier: data.content,
    sources: data.sources ?? [],
    notes: data.notes ?? [],
    createdAt: data.created_at,
  };

  return (
    <>
      <Header email={user.email} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        <DossierView result={result} />
      </main>
    </>
  );
}

export default function DossierPage(props: PageProps<"/dossier/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <SavedDossier params={props.params} />
    </Suspense>
  );
}
