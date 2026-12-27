import { isSocial, newsStart, OUTLETS, pickNew, pickNews, pickResults, resultsStart, type NewsPage } from "./news";
import type { NewsUpdate } from "./interview";
import { JOB_SITES, pickJobPosts, type JobPost } from "./job-posts";

/**
 * Web research step: asks Tavily what the company does, who owns it, who it competes with, and for its latest
 * financial results and news.
 * Returns numbered sources so the AI can cite them as [1], [2], ...
 */
export type Source = {
  n: number;
  title: string;
  url: string;
  snippet: string;
  kind: "overview" | "results" | "news"; // which search found it
  date?: string; // when a results or news page was published, as YYYY-MM-DD
};

async function tavilySearch(options: object): Promise<NewsPage[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.TAVILY_API_KEY}`,
    },
    body: JSON.stringify({ search_depth: "basic", ...options }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Tavily ${res.status}`);
  const data = (await res.json()) as { results?: NewsPage[] };
  return data.results ?? [];
}

const searchPages = (query: string, max_results: number) => tavilySearch({ query, topic: "general", max_results });

const searchDated = (query: string, start: string) =>
  tavilySearch({
    query,
    topic: "news",
    max_results: 20,
    start_date: start,
    filter_by_published_date: true, // leave out pages without a date
    include_domains: OUTLETS,
    include_domains_mode: "prefer", // others may still appear, like the company's own newsroom
  });

/** Not "latest news": that finds pages with that title, which are lists and not stories. */
const searchNews = (company: string, start: string) => searchDated(`${company} company announces`, start);

/** "Find the job post": open jobs seen in the last month. Throws when the search fails. */
export async function findJobPosts(company: string, role: string): Promise<JobPost[]> {
  const pages = await tavilySearch({
    query: `${role} at ${company} job`,
    topic: "general",
    max_results: 15,
    time_range: "month",
    include_raw_content: "text", // the whole page, because the post itself is what they need
    include_domains: JOB_SITES,
    include_domains_mode: "prefer",
  });
  return pickJobPosts(pages, company, role);
}

const isoDate = (date?: string | null) => (date ? new Date(date).toISOString().slice(0, 10) : undefined);

export async function research(company: string): Promise<{ sources: Source[]; ok: boolean }> {
  if (!process.env.TAVILY_API_KEY) return { sources: [], ok: false };

  /** A failed search gives no results, so it doesn't throw away what the other one found. */
  function noResults(err: unknown): NewsPage[] {
    console.error("search failed:", err instanceof Error ? err.message : err);
    return [];
  }

  try {
    const [about, owner, rivals, reports, stories] = await Promise.all([
      searchPages(`${company} company what they do customers funding employees`, 5).catch(noResults),
      searchPages(`who owns ${company}, parent company, acquisition, funding stage`, 4).catch(noResults),
      searchPages(`${company} main competitors and rivals`, 3).catch(noResults),
      searchDated(`${company} quarterly results revenue profit loss`, resultsStart()).catch(noResults),
      searchNews(company, newsStart()).catch(noResults),
    ]);

    // Each page once. One found by several searches counts as news first, then as results.
    const found = new Map<string, { page: NewsPage; kind: Source["kind"] }>();
    for (const page of [...about, ...owner, ...rivals]) if (!isSocial(page.url)) found.set(page.url, { page, kind: "overview" });
    for (const page of pickResults(company, reports)) found.set(page.url, { page, kind: "results" });
    for (const page of pickNews(company, stories)) found.set(page.url, { page, kind: "news" });

    const sources = [...found.values()].map(({ page, kind }, i): Source => ({
      n: i + 1,
      title: page.title,
      url: page.url,
      snippet: page.content.slice(0, kind === "news" ? 600 : 1000), // short, so the prompt stays small
      kind,
      ...(kind === "overview" ? {} : { date: isoDate(page.published_date) }),
    }));
    return { sources, ok: sources.length > 0 };
  } catch (err) {
    console.error("research failed:", err instanceof Error ? err.message : err);
    // Research being down should not stop the brief: generate from the job description alone.
    return { sources: [], ok: false };
  }
}

/** "Check for updates": one news search, no AI. Throws when the search fails, so that isn't shown as "nothing new". */
export async function findUpdates(company: string, known: { title: string; url: string }[], madeOn: string): Promise<NewsUpdate[]> {
  const since = [madeOn.slice(0, 10), newsStart()].sort()[1]; // the later of the two
  const pages = pickNew(company, await searchNews(company, since), known, since);
  return pages.map(({ title, url, published_date }) => ({ title, url, date: isoDate(published_date)! }));
}
