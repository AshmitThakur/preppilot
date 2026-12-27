/**
 * Prints the numbers for one or more runs side by side.
 *   npm run eval:report -- baseline round1
 *   npm run eval:report -- baseline --list     also list the news, facts and questions that failed
 *   npm run eval:report -- round1 --rescore    score the saved answers again with today's scoring rule (no AI)
 */
import { loadAll, type Saved } from "./files";
import { scoreMatch } from "../src/lib/match";
import { measure, type Measured, type Share } from "./measure";

const pct = ({ yes, of }: Share) => (of ? `${Math.round((yes / of) * 100)}% (${yes}/${of})` : "-");

const ROWS: [string, (m: Measured) => string][] = [
  ["Briefs made", (m) => String(m.briefs)],
  ["News items per brief", (m) => m.news.perBrief.toFixed(1)],
  ["News backed by its source", (m) => pct(m.news.backed)],
  ["News whose source names the company", (m) => pct(m.news.names)],
  ["News from the company or a known outlet", (m) => pct(m.news.goodSite)],
  ["News from collecting sites", (m) => pct(m.news.collectors)],
  ["News linked to an article, not a list page", (m) => pct(m.news.article)],
  ["News with a known date", (m) => pct(m.news.dated)],
  ["News from the last 6 months", (m) => pct(m.news.recent)],
  ["Company facts backed by a source", (m) => pct(m.facts.backed)],
  ["Role and case questions specific to the job", (m) => pct(m.questions.specific)],
  ["Questions repeated across jobs", (m) => pct(m.questions.repeated)],
  ["Better resume scored higher", (m) => pct(m.scores.rightOrder)],
  ["Score spread over 3 runs (points)", (m) => m.scores.averageSpread.toFixed(1)],
  ["Response time, middle (s)", (m) => m.speed.median.toFixed(1)],
  ["Response time, slowest (s)", (m) => m.speed.slowest.toFixed(1)],
  ["Fell back to another model", (m) => pct(m.fallback.fellBack)],
  ["Needed a retry", (m) => pct(m.fallback.retried)],
  ["Ended on the template", (m) => pct(m.fallback.template)],
];

const args = process.argv.slice(2);
const labels = args.filter((a) => !a.startsWith("--"));
const rescored = (all: Saved[]) =>
  all.map((r) => {
    const { match } = r.dossier;
    return match?.requirements ? { ...r, dossier: { ...r.dossier, match: scoreMatch(match.requirements, match.weakest) } } : r;
  });
const runs = labels.map((label) => measure(args.includes("--rescore") ? rescored(loadAll(label)) : loadAll(label)));

console.log(`| Measure | ${labels.join(" | ")} |\n| --- |${" --- |".repeat(labels.length)}`);
for (const [name, value] of ROWS) console.log(`| ${name} | ${runs.map(value).join(" | ")} |`);

runs.forEach((m, i) => {
  console.log(`\n${labels[i]}: scores for strong, average, weak, wrong field, nearly empty`);
  for (const r of m.scores.ranking) console.log(`  ${r.jobId}: ${r.scores.join(", ")}`);
  for (const r of m.scores.repeats) console.log(`  ${r.jobId}, average resume three times: ${r.runs.join(", ")}`);
  if (!args.includes("--list")) return;
  console.log("\nNews");
  for (const n of m.news.list) console.log(`  ${n.backed ? "ok  " : "BAD "} ${n.names ? "" : "[company not named] "}${n.site}${n.article ? "" : ", list page"}, ${n.days ?? "?"} days | ${n.jobId}: ${n.headline} <- ${n.source.title} (${n.source.url})`);
  console.log("\nCompany facts not backed");
  for (const f of m.facts.list.filter((f) => !f.backed)) console.log(`  ${f.jobId}: ${f.claim}`);
  console.log("\nRole and case questions that could be for any job");
  for (const q of m.questions.list.filter((q) => !q.specific && (q.kind === "role" || q.kind === "case"))) console.log(`  ${q.jobId}: ${q.question}`);
  console.log("\nFailed calls");
  for (const reason of m.fallback.reasons) console.log(`  ${reason}`);
});
