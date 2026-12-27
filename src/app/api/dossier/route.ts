import { createClient } from "@/lib/supabase/server";
import { DossierRequestSchema } from "@/lib/schema";
import { research } from "@/lib/research";
import { readResume } from "@/lib/resume";
import { isShort } from "@/lib/describe";
import { generateDossier } from "@/lib/generate";
import { withinLimit } from "@/lib/limit";

// Model calls can take a while; allow up to 2 minutes on Vercel.
export const maxDuration = 120;

/**
 * POST /api/dossier  (multipart form: company, jobDescription, described?, resume?)
 * Pipeline: check user -> validate input -> check limit -> research -> generate (with fallbacks) -> save.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "Couldn't read the form. Reload the page and try again." }, { status: 400 });
  const input = DossierRequestSchema.safeParse({
    company: form.get("company"),
    jobDescription: form.get("jobDescription"),
    described: form.get("described") === "yes",
  });
  if (!input.success) {
    return Response.json({ error: input.error.issues[0]?.message ?? "Check the form." }, { status: 400 });
  }
  const { company, jobDescription, described } = input.data;

  if (!(await withinLimit(supabase, "brief"))) {
    return Response.json({ error: "You've reached the limit of 10 briefs an hour. Try again later." }, { status: 429 });
  }

  const notes: string[] = [];

  // Resume is optional; a bad file is a note, not a failure.
  let resumeText: string | null = null;
  const resume = form.get("resume");
  if (resume instanceof File && resume.size > 0) {
    const read = await readResume(resume);
    resumeText = read.text;
    if (read.problem) notes.push(read.problem);
  }

  const { sources, ok: researchOk } = await research(company);
  if (!researchOk) notes.push("Live research was unavailable, so company facts and news may be missing.");

  const { dossier, run } = await generateDossier({ company, jobDescription, resumeText, sources, short: described || isShort(jobDescription) });
  if (run.errors.length) console.warn("model problems:", run.errors);
  if (run.model === "template") notes.push("Every AI model failed, so this is a basic version of the brief.");

  // Save the dossier and its run log. Row-level security ties both rows to this user.
  let id: string | null = null;
  const { data: saved, error: saveError } = await supabase
    .from("dossiers")
    .insert({ company, job_description: jobDescription, content: dossier, sources, notes })
    .select("id")
    .single();

  if (saveError) {
    console.error("save dossier failed:", saveError.message);
    notes.push("Couldn't save this brief to your history.");
  } else {
    id = saved.id;
    const { error: runError } = await supabase.from("runs").insert({
      dossier_id: id,
      model: run.model,
      attempts: run.attempts,
      latency_ms: run.latencyMs,
      fell_back: run.fellBack,
      errors: run.errors,
    });
    if (runError) console.error("save run failed:", runError.message);
  }

  // Only what the page shows. The errors stay on the server.
  const shown = { model: run.model, latencyMs: run.latencyMs };
  return Response.json({ id, company, dossier, sources, run: shown, notes });
}
