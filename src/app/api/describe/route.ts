import { checkDescription, DescribeRequestSchema, DescribeSchema } from "@/lib/describe";
import { askModels } from "@/lib/generate";
import { withinLimit } from "@/lib/limit";
import { buildDescribePrompt } from "@/lib/prompt";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 120;

/**
 * POST /api/describe  (JSON: text)
 * Turns what somebody said about a job into the company, the role and the details, for them to check in the form.
 * Nothing is saved, and no brief is started.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const input = DescribeRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: input.error.issues[0]?.message ?? "Say a little more about the job." }, { status: 400 });
  const { text } = input.data;

  if (!(await withinLimit(supabase, "describe"))) {
    return Response.json({ error: "You've done this 20 times this hour. You can still fill in the form yourself." }, { status: 429 });
  }

  const { data, run } = await askModels(buildDescribePrompt(text), DescribeSchema, {
    improve: (answer) => checkDescription(answer, text).problems.join("\n") || null,
  });
  if (run.errors.length) console.warn("model problems:", run.errors);
  if (!data) return Response.json({ error: "Couldn't fill in the form right now. Try again in a minute, or fill it in yourself." }, { status: 503 });
  return Response.json(checkDescription(data, text).description);
}
