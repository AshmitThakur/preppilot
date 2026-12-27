/**
 * AI JUDGE. A second opinion on whether each news item and company fact is backed, because code can only
 * compare words. An AI can be wrong too, so 20 of its answers go into eval/HAND_CHECK.md for a person to check.
 *
 *   npm run eval:judge -- <label>       about 3 AI calls, saved as it goes
 */
import { writeFileSync } from "node:fs";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { companyLines } from "../src/lib/company";
import { load, loadAll, RESULTS, save, type Saved } from "./files";
import { JOBS } from "./jobs";
import { backed } from "./measure";

/** Not the model that writes most briefs, so it isn't marking its own work. */
const JUDGE = process.env.JUDGE_MODEL || "gemini-3.6-flash";
const PAUSE_MS = 13_000;
const JOBS_PER_CALL = 5;

const Verdicts = z.object({
  verdicts: z.array(
    z.object({
      id: z.number().int(),
      verdict: z.enum(["backed", "partly", "not backed"]),
      rightCompany: z.boolean(),
      reason: z.string(),
    }),
  ),
});

type Claim = { jobId: string; type: "news" | "fact"; source: number; claim: string; evidence: string; url: string };
type Judged = Claim & { verdict: string; rightCompany: boolean; reason: string; code: boolean };

async function main() {
  const label = process.argv[2];
  const folder = `${RESULTS}/${label}-judge`;
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const base = loadAll(label).filter((r) => r.resume === "average" && r.run === 1);
  const todo = base.filter((r) => !load(`${folder}/${r.jobId}.json`));
  console.log(`${Math.ceil(todo.length / JOBS_PER_CALL)} AI calls needed (${JUDGE}).`);

  for (let start = 0; start < todo.length; start += JOBS_PER_CALL) {
    const group = todo.slice(start, start + JOBS_PER_CALL);
    const claims: (Claim & { id: number })[] = [];
    const parts = group.map((r) => {
      const job = JOBS.find((j) => j.id === r.jobId)!;
      const own = claimsOf(r).map((c, i) => ({ ...c, id: claims.length + i }));
      claims.push(...own);
      return `## ${job.company}
Job description: ${job.text}
Sources:
${r.sources.map((s) => `[${s.n}] ${s.title}. ${s.snippet}`).join("\n")}
Claims:
${own.map((c) => `#${c.id} (${c.source ? `news, check against source [${c.source}] only` : "fact"}) ${c.claim}`).join("\n")}`;
    });
    const prompt = `You are checking claims about companies for mistakes. Be strict, and use only the evidence given, never your own knowledge.
The job description shows which company is meant. Other companies and products can share its name.

${parts.join("\n\n")}

For every claim, by its # number, give:
- verdict: "backed" when the evidence says all of it, "partly" when it says some of it, "not backed" when it doesn't.
- rightCompany: false when the claim is about a different company or thing that shares the name.
- reason: under 15 words.`;
    let text: string;
    try {
      const res = await ai.models.generateContent({
        model: JUDGE,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(Verdicts),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal: AbortSignal.timeout(120_000),
        },
      });
      text = res.text ?? "";
    } catch (error) {
      const message = String(error);
      console.log(`failed: ${/"quotaId":\s*"([^"]+)"/.exec(message)?.[1] ?? message.slice(0, 200)}`);
      console.log("PAUSED: run the same command again later.");
      process.exit(2);
    }
    const { verdicts } = Verdicts.parse(JSON.parse(text));
    for (const r of group) {
      const judged = claims.filter((c) => c.jobId === r.jobId).flatMap(({ id, ...c }): Judged[] => {
        const v = verdicts.find((x) => x.id === id);
        return v ? [{ ...c, verdict: v.verdict, rightCompany: v.rightCompany, reason: v.reason, code: backed(c.claim, c.evidence) }] : [];
      });
      save(folder, r.jobId, judged);
    }
    console.log(`${group.map((r) => r.jobId).join(", ")}: ${verdicts.length} of ${claims.length} claims judged`);
    if (start + JOBS_PER_CALL < todo.length) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }
  summary(base.map((r) => r.jobId), folder, label);
}

/** Every news item and company fact in a brief, with the text that should back it. */
function claimsOf(r: Saved): Claim[] {
  const job = JOBS.find((j) => j.id === r.jobId)!;
  const everything = `${job.text}\n${r.sources.map((s) => `${s.title}. ${s.snippet}`).join("\n")}`;
  return [
    ...r.dossier.news.flatMap((n): Claim[] => {
      const s = r.sources.find((x) => x.n === n.source);
      return s ? [{ jobId: r.jobId, type: "news", source: s.n, claim: n.headline, evidence: `${s.title}. ${s.snippet}`, url: s.url }] : [];
    }),
    ...companyLines(r.dossier.company)
      .filter(({ text }) => !/not found/i.test(text))
      .map(({ label, text, source }): Claim => {
        const own = r.sources.find((s) => s.n === source); // older briefs don't say which source
        const claim = own ? `${label}: ${text}` : text;
        return { jobId: r.jobId, type: "fact", source: 0, claim, evidence: own ? `${own.title}. ${own.snippet}` : everything, url: own?.url ?? "" };
      }),
  ];
}

function summary(jobIds: string[], folder: string, label: string) {
  const all = jobIds.flatMap((id) => load<Judged[]>(`${folder}/${id}.json`) ?? []);
  for (const type of ["news", "fact"] as const) {
    const some = all.filter((j) => j.type === type);
    const count = (v: string) => some.filter((j) => j.verdict === v).length;
    console.log(`${type}: ${some.length} claims | backed ${count("backed")}, partly ${count("partly")}, not backed ${count("not backed")} | wrong company ${some.filter((j) => !j.rightCompany).length} | code and AI agree on ${some.filter((j) => j.code === (j.verdict === "backed")).length}`);
  }
  for (const j of all.filter((x) => x.verdict !== "backed" || !x.rightCompany)) console.log(`  ${j.verdict}${j.rightCompany ? "" : ", WRONG COMPANY"} | ${j.jobId}: ${j.claim} (${j.reason})`);
  if (!process.argv.includes("--hand-check")) return;

  // Every doubtful one first, then ones it passed, from as many jobs as possible.
  const news = all.filter((j) => j.type === "news");
  const doubtful = news.filter((j) => j.verdict !== "backed" || !j.rightCompany || !j.code);
  const passed = news.filter((j) => !doubtful.includes(j));
  const spread = (list: Judged[]) => [...list].sort((a, b) => list.filter((x) => x.jobId === a.jobId).indexOf(a) - list.filter((x) => x.jobId === b.jobId).indexOf(b));
  const picked = [...spread(doubtful).slice(0, 10), ...spread(passed)].slice(0, 20);
  const cell = (s: string) => s.replaceAll("|", "/").replace(/\s+/g, " ");
  writeFileSync(
    "eval/HAND_CHECK.md",
    `# 20 results to check by hand\n\nAn AI (${JUDGE}) judged these from the "${label}" run. Open each source and write **yes** or **no** in the last column: does the source say what the claim says, about the right company?\n\n| # | Company | Claim in the brief | Source | AI said | Code said | You say |\n| --- | --- | --- | --- | --- | --- | --- |\n${picked
      .map((j, i) => `| ${i + 1} | ${JOBS.find((x) => x.id === j.jobId)!.company} | ${cell(j.claim)} | [${new URL(j.url).hostname}](${j.url}) | ${j.verdict}${j.rightCompany ? "" : ", wrong company"}: ${cell(j.reason)} | ${j.code ? "backed" : "not backed"} | |`)
      .join("\n")}\n`,
  );
  console.log(`Wrote eval/HAND_CHECK.md with ${picked.length} rows.`);
}

main();
