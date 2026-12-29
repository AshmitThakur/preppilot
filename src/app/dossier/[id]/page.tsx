import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/Header";
import { DossierView } from "@/components/DossierView";
import { Icon } from "@/components/icons";
import { PageLoading } from "@/components/PageLoading";
import { PLAN_COLUMNS, type Plan } from "@/lib/interview";
import { findJobTitle } from "@/lib/job-title";
import { companySite } from "@/lib/logo";
import type { DossierResult } from "@/lib/types";

type PlanRow = { interview_at: string | null; status: string; ready: number[]; updates: unknown; checked_at: string | null };

const toPlan = (row: PlanRow): Plan => ({
  interviewAt: row.interview_at,
  status: row.status as Plan["status"],
  ready: row.ready,
  updates: row.updates as Plan["updates"],
  checkedAt: row.checked_at,
});

async function SavedDossier({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Another user's id returns nothing here: row-level security hides the row entirely.
  // The plan is asked for on its own, so a brief still opens when 002_interview.sql hasn't been run yet.
  const [{ data, error }, { data: plan, error: planError }] = await Promise.all([
    supabase
      .from("dossiers")
      .select("id, company, job_description, content, sources, notes, created_at")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("dossiers").select(PLAN_COLUMNS).eq("id", id).maybeSingle(),
  ]);
  // 22P02 means the address doesn't contain a proper id. Anything else is a real database problem.
  if (error && error.code !== "22P02") throw new Error(`load dossier failed: ${error.message}`);
  if (!data) notFound();
  if (planError) console.error("load plan failed:", planError.message);

  const result: DossierResult = {
    id: data.id,
    company: data.company,
    site: companySite({ company: data.company, post: data.job_description, sources: data.sources ?? [], facts: data.content.company, news: data.content.news }),
    jobTitle: findJobTitle(data.job_description),
    dossier: data.content,
    sources: data.sources ?? [],
    notes: data.notes ?? [],
    createdAt: data.created_at,
    plan: plan && toPlan(plan),
  };

  return (
    <>
      <Header email={user.email} />
      <main className="flex-1">
        <DossierView
          result={result}
          top={<Link href="/history" className="inline-flex items-center gap-2 py-1.5 font-semibold underline-offset-4 hover:underline"><Icon name="back" /> All your interviews</Link>}
        />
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
