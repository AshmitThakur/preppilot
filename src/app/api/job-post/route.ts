import { JobPostRequestSchema } from "@/lib/job-posts";
import { withinLimit } from "@/lib/limit";
import { findJobPosts } from "@/lib/research";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/job-post  (JSON: company, role)
 * "Find the job post": one web search, no AI. The person picks one, or none.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const input = JobPostRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: input.error.issues[0]?.message ?? "Enter the company and the role." }, { status: 400 });

  if (!(await withinLimit(supabase, "jobPost"))) {
    return Response.json({ error: "You've searched for 10 job posts this hour. You can carry on without one." }, { status: 429 });
  }

  try {
    return Response.json({ posts: await findJobPosts(input.data.company, input.data.role) });
  } catch (error) {
    console.error("job search failed:", error instanceof Error ? error.message : error);
    return Response.json({ error: "The search didn't answer. Try again in a minute, or carry on without it." }, { status: 503 });
  }
}
