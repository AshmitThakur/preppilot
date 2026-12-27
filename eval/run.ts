/**
 * Makes the test briefs with the app's own code, slowly, saving each one.
 *
 *   npm run eval -- <label>            the 14 jobs used for improving
 *   npm run eval -- <label> --held     the 6 held-back jobs
 *   npm run eval -- <label> --count    only say how many calls it needs
 *   npm run eval -- <label> --sources  only search, and list the news it would use (no AI)
 *
 * Run it again with the same label to carry on where it stopped.
 */
import { createHash } from "node:crypto";
import { generateDossier } from "../src/lib/generate";
import { research } from "../src/lib/research";
import { CACHE, load, RESULTS, save, type Saved } from "./files";
import { plan } from "./plan";
import { RESUMES } from "./resumes";

const PAUSE_MS = 8_000; // between briefs, to stay under the free limit per minute
const MINUTE_MS = 65_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type SearchReply = { ms: number; body: { results?: { url: string; published_date?: string }[] } };
let calls: Saved["calls"] = [];
let lastReply = "";
let quota = "";
let searchMs = 0;
let newSearches = 0;
let dates: Record<string, string> = {};

/**
 * Stands between the app and the internet. The same search is only paid for once: after that the saved
 * reply is used, so two versions of the app are compared on the same search results.
 */
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  const started = Date.now();

  if (url.startsWith("https://api.tavily.com/")) {
    const name = createHash("sha256").update(String(init?.body).replace(/"start_date":"[^"]*",/, "")).digest("hex").slice(0, 16);
    let saved = load<SearchReply>(`${CACHE}/${name}.json`);
    if (!saved) {
      const res = await realFetch(input, init);
      if (!res.ok) {
        console.log(`  search failed with ${res.status}`);
        return res;
      }
      saved = { ms: Date.now() - started, body: await res.json() };
      save(CACHE, name, saved);
      newSearches++;
    }
    searchMs = Math.max(searchMs, saved.ms); // the two searches run side by side
    for (const r of saved.body.results ?? []) if (r.published_date) dates[r.url] = r.published_date;
    return Response.json(saved.body);
  }

  const model = /models\/([^:]+):/.exec(url)?.[1] ?? new URL(url).hostname;
  try {
    const res = await realFetch(input, init);
    const text = await res.clone().text();
    calls.push({ model, status: res.status, ms: Date.now() - started });
    if (res.ok) lastReply = JSON.parse(text).candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    if (res.status === 429 && model.includes("lite")) quota = text;
    return res;
  } catch (error) {
    calls.push({ model, status: 0, ms: Date.now() - started });
    throw error;
  }
};

function questionKinds(): string[] {
  try {
    return JSON.parse(lastReply).questions.map((q: { kind: string }) => q.kind);
  } catch {
    return [];
  }
}

async function main() {
  const [label, ...flags] = process.argv.slice(2);
  if (!label || label.startsWith("--")) throw new Error("Give this run a name, for example: npm run eval -- baseline");
  const cases = plan(flags.includes("--held"));
  const folder = `${RESULTS}/${label}`;
  const todo = cases.filter((c) => !load(`${folder}/${c.id}.json`));
  const companies = new Set(todo.map((c) => c.job.id)).size;
  console.log(
    `${cases.length} briefs, ${todo.length} still to make. That is about ${todo.length} to ${Math.ceil(todo.length * 1.4)} AI calls, ` +
      `and at most ${companies * 2} searches. About ${Math.ceil((todo.length * 14) / 60)} minutes.`,
  );
  if (flags.includes("--count")) return;
  if (flags.includes("--sources")) {
    if (flags.includes("--held")) throw new Error("The held-back jobs must stay unseen.");
    for (const company of new Set(cases.map((c) => c.job.company))) {
      const { sources } = await research(company);
      console.log(`\n${company}`);
      for (const s of sources.filter((x) => x.kind === "news")) console.log(`  ${s.date} ${s.title.slice(0, 110)} | ${new URL(s.url).hostname}`);
    }
    return;
  }

  for (const [i, c] of todo.entries()) {
    for (let attempt = 1; ; attempt++) {
      [calls, lastReply, quota, searchMs, dates] = [[], "", "", 0, {}];
      const { sources } = await research(c.job.company);
      const { dossier, run } = await generateDossier({
        company: c.job.company,
        jobDescription: c.job.text,
        resumeText: RESUMES[c.resume].replace(/\s+/g, " "),
        sources,
      });
      if (!quota) {
        const { id, resume, run: n } = c;
        save(folder, id, { id, jobId: c.job.id, resume, run: n, dossier, sources, info: run, searchMs, dates, kinds: questionKinds(), calls } satisfies Saved);
        // The held-back jobs stay a surprise: only the count is shown.
        const detail = flags.includes("--held") ? "" : ` | ${run.model} | ${(run.latencyMs / 1000).toFixed(1)}s | score ${dossier.match?.score ?? "-"} | calls ${calls.length}`;
        console.log(`${i + 1}/${todo.length} ${flags.includes("--held") ? "done" : id}${detail}`);
        break;
      }
      // Out of free calls. This brief isn't saved, because it says nothing about the app.
      console.log(`  limit reached: ${/"quotaId":\s*"([^"]+)"/.exec(quota)?.[1] ?? "unknown"} ${/"quotaValue":\s*"([^"]+)"/.exec(quota)?.[1] ?? ""}`);
      if (attempt === 2) {
        console.log("PAUSED: the free limit is used up. Run the same command again later to carry on.");
        process.exit(2);
      }
      await sleep(MINUTE_MS);
    }
    await sleep(PAUSE_MS);
  }
  console.log(`Finished ${label}. New searches: ${newSearches}.`);
}

main();
