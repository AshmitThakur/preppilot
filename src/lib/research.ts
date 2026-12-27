import { newsStart, OUTLETS, pickNew, pickNews, type NewsPage } from "./news";
import type { NewsUpdate } from "./interview";

/**
 * Web research step: asks Tavily for recent news and a company overview.
 * Returns numbered sources so the AI can cite them as [1], [2], ...
 */
export type Source = {
  n: number;
  title: string;
  url: string;
  snippet: string;
  kind: "overview" | "news"; // which search found it
  date?: string; // when a news page was published, as YYYY-MM-DD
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

/** Not "latest news": that finds pages with that title, which are lists and not stories. */
const searchNews = (company: string, start: string) =>
  tavilySearch({
    query: `${company} company announces`,
    topic: "news",
    max_results: 20,
    start_date: start,
    filter_by_published_date: true, // leave out pages without a date
    include_domains: OUTLETS,
    include_domains_mode: "prefer", // others may still appear, like the company's own newsroom
  });

const isoDate = (date?: string | null) => (date ? new Date(date).toISOString().slice(0, 10) : undefined);

export async function research(company: string): Promise<{ sources: Source[]; ok: boolean }> {
  if (!process.env.TAVILY_API_KEY) return { sources: [], ok: false };

  /** A failed search gives no results, so it doesn't throw away what the other one found. */
  function noResults(err: unknown): NewsPage[] {
    console.error("search failed:", err instanceof Error ? err.message : err);
    return [];
  }

  try {
    const [overview, found] = await Promise.all([
      tavilySearch({
        query: `${company} company what they do customers funding employees`,
        topic: "general",
        max_results: 5,
      }).catch(noResults),
      searchNews(company, newsStart()).catch(noResults),
    ]);
    const news = pickNews(company, found);

    // A page found by both searches counts as news.
    const newsUrls = new Set(news.map((r) => r.url));
    const pages = [...overview.filter((r) => !newsUrls.has(r.url)), ...news];

    const sources = pages.map((r, i): Source => ({
      n: i + 1,
      title: r.title,
      url: r.url,
      snippet: r.content.slice(0, 600), // short, so the prompt stays small
      ...(newsUrls.has(r.url) ? { kind: "news", date: isoDate(r.published_date) } : { kind: "overview" }),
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
