/** Turns saved briefs into numbers. Everything here is plain code: no AI judges anything in this file. */
import type { Saved } from "./files";
import { JOBS } from "./jobs";
import { AGGREGATORS, OUTLETS, OWN_SITES } from "./outlets";

const STOP = new Set(
  "a an and are as at be been but by can could did do does for from had has have he her his how i if in into is it its just may more most my new no not of on one only or our out over own said says she so some than that the their them then there these they this those through to up us was we were what when where which who why will with would you your about after all also any because before between both each few other such under very while first last two three year years time tell me walk talk give make made use used using work working team company role job people someone something situation handle ensure explain describe example experience project approach".split(
    " ",
  ),
);

/** Words cut down to a rough stem, so "refunds" and "refund" count as the same word. */
export function stems(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}+#.]+/gu) ?? [])
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(ings?|ies|ied|ers?|ed|es|s|e|y)$/, "") : w));
}

const numbers = (text: string) => (text.match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[,.]+$/, "").replaceAll(",", "")).filter((n) => n !== "");

/** Backed: every number is in the source, and so are at least 60% of the words that matter. */
export function backed(claim: string, evidence: string): boolean {
  const have = new Set(stems(evidence));
  const haveNumbers = new Set(numbers(evidence));
  const need = stems(claim);
  if (numbers(claim).some((n) => !haveNumbers.has(n))) return false;
  return need.length === 0 || need.filter((w) => have.has(w)).length / need.length >= 0.6;
}

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");
const on = (url: string, sites: readonly string[]) => sites.some((s) => host(url) === s || host(url).endsWith(`.${s}`));

export function siteKind(url: string, jobId: string): "own site" | "known outlet" | "collector" | "other" {
  if (on(url, OWN_SITES[jobId] ?? [])) return "own site";
  if (on(url, OUTLETS)) return "known outlet";
  if (on(url, AGGREGATORS)) return "collector";
  return "other";
}

/** A page that lists many stories, like "Zerodha: Latest News, Photos". The story may be gone from it tomorrow. */
export function isListPage(url: string, title: string): boolean {
  return (
    /\/(topics?|tags?|about|companies|company|dossier|brandpedia|stocksupdate|c)\/|\/(news|newsroom|press|media-contacts|latest-news)\/?(\.html?)?$|\/page-\d+/i.test(new URL(url).origin === url ? "/" : new URL(url).pathname) ||
    /latest (news|articles|updates)|news (and|&) (updates|videos|press)|news headlines|news updates|dated (updates|events)|in the (news|press)$|newsroom$|\bnews \d{4}\b/i.test(title)
  );
}

const mentions = (company: string, text: string) => new RegExp(`(?<![\\p{L}\\p{N}])${company.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(text);

/** Words found in at most 3 of the 20 job descriptions. A question using one is about this job, not any job. */
const inJobs = new Map<string, number>();
for (const job of JOBS) for (const w of new Set(stems(job.text))) inJobs.set(w, (inJobs.get(w) ?? 0) + 1);
export function isSpecific(question: string, jobId: string): boolean {
  const own = new Set(stems(JOBS.find((j) => j.id === jobId)!.text));
  return stems(question).some((w) => own.has(w) && inJobs.get(w)! <= 3);
}

const DAY = 24 * 60 * 60 * 1000;
const TODAY = Date.parse("2026-12-27T00:00:00Z"); // when the searches were made
const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : NaN);
const share = (values: boolean[]) => ({ yes: values.filter(Boolean).length, of: values.length });
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? NaN;

export type Share = { yes: number; of: number };

export function measure(all: Saved[]) {
  // Every job counts once: the average resume, first run.
  const base = all.filter((r) => r.resume === "average" && r.run === 1);
  const company = (r: Saved) => JOBS.find((j) => j.id === r.jobId)!.company;
  const jobText = (r: Saved) => JOBS.find((j) => j.id === r.jobId)!.text;

  const news = base.flatMap((r) =>
    r.dossier.news.flatMap((item) => {
      const source = r.sources.find((s) => s.n === item.source);
      if (!source) return [];
      const text = `${source.title} ${source.snippet}`;
      const date = r.dates[source.url];
      return [
        {
          jobId: r.jobId,
          headline: item.headline,
          source,
          backed: backed(item.headline, text),
          names: mentions(company(r), text),
          site: siteKind(source.url, r.jobId),
          article: !isListPage(source.url, source.title),
          days: date ? Math.round((TODAY - Date.parse(date)) / DAY) : null,
        },
      ];
    }),
  );

  const facts = base.flatMap((r) => {
    const evidence = `${jobText(r)} ${r.sources.map((s) => `${s.title} ${s.snippet}`).join(" ")}`;
    const { summary, customers, stage } = r.dossier.company;
    return [summary, customers, stage]
      .filter((claim) => !/not found/i.test(claim))
      .map((claim) => ({ jobId: r.jobId, claim, backed: backed(claim, evidence) }));
  });

  // Behaviour and resume questions are allowed to be general, so they are counted apart.
  const questions = base.flatMap((r) =>
    r.dossier.questions.map((question, i) => ({ jobId: r.jobId, question, kind: r.kinds[i] ?? "unknown", specific: isSpecific(question, r.jobId) })),
  );
  const aboutJob = questions.filter((q) => q.kind === "role" || q.kind === "case");
  const asked = questions.map((q) => stems(q.question).sort().join(" "));

  const score = (jobId: string, resume: string, run = 1) => all.find((r) => r.jobId === jobId && r.resume === resume && r.run === run)?.dossier.match?.score;
  const compared = [...new Set(all.filter((r) => r.resume === "strong").map((r) => r.jobId))];
  const ranking = compared.map((jobId) => ({
    jobId,
    scores: ["strong", "average", "weak", "wrongField", "nearlyEmpty"].map((resume) => score(jobId, resume)),
  }));
  const PAIRS = [[0, 1], [1, 2], [0, 2], [1, 3], [1, 4]]; // better first
  const pairs = ranking.flatMap(({ scores }) => PAIRS.map(([a, b]) => (scores[a] ?? NaN) > (scores[b] ?? NaN)));

  const repeats = compared.map((jobId) => {
    const runs = [1, 2, 3].map((run) => score(jobId, "average", run)).filter((s) => s !== undefined);
    return { jobId, runs, spread: Math.max(...runs) - Math.min(...runs) };
  });

  const times = all.map((r) => (r.info.latencyMs + r.searchMs) / 1000);
  return {
    briefs: all.length,
    news: {
      items: news.length,
      perBrief: average(base.map((r) => r.dossier.news.length)),
      backed: share(news.map((n) => n.backed)),
      names: share(news.map((n) => n.names)),
      goodSite: share(news.map((n) => n.site === "own site" || n.site === "known outlet")),
      collectors: share(news.map((n) => n.site === "collector")),
      article: share(news.map((n) => n.article)),
      dated: share(news.map((n) => n.days !== null)),
      recent: share(news.map((n) => n.days !== null && n.days <= 183)),
      list: news,
    },
    facts: { backed: share(facts.map((f) => f.backed)), list: facts },
    questions: {
      specific: share(aboutJob.map((q) => q.specific)),
      repeated: share(asked.map((q, i) => asked.indexOf(q) !== i)),
      list: questions,
    },
    scores: { ranking, rightOrder: share(pairs), repeats, averageSpread: average(repeats.map((r) => r.spread)) },
    speed: { median: median(times), slowest: Math.max(...times) },
    fallback: {
      fellBack: share(all.map((r) => r.info.fellBack)),
      retried: share(all.map((r) => r.info.attempts > 1)),
      template: share(all.map((r) => r.info.model === "template")),
      reasons: all.flatMap((r) => r.info.errors.map((e) => `${r.id}: ${e.slice(0, 160)}`)),
    },
  };
}

export type Measured = ReturnType<typeof measure>;
