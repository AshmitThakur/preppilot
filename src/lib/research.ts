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
};

type TavilyResult = { title: string; url: string; content: string };

async function tavilySearch(query: string, topic: "news" | "general"): Promise<TavilyResult[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.TAVILY_API_KEY}`,
    },
    body: JSON.stringify({ query, topic, max_results: 5, search_depth: "basic" }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Tavily ${res.status}`);
  const data = (await res.json()) as { results?: TavilyResult[] };
  return data.results ?? [];
}

export async function research(company: string): Promise<{ sources: Source[]; ok: boolean }> {
  if (!process.env.TAVILY_API_KEY) return { sources: [], ok: false };

  /** A failed search gives no results, so it doesn't throw away what the other one found. */
  function noResults(err: unknown): TavilyResult[] {
    console.error("search failed:", err instanceof Error ? err.message : err);
    return [];
  }

  try {
    const [overview, news] = await Promise.all([
      tavilySearch(`${company} company what they do customers funding employees`, "general").catch(noResults),
      tavilySearch(`${company} latest news`, "news").catch(noResults),
    ]);

    // A page found by both searches counts as news.
    const newsUrls = new Set(news.map((r) => r.url));

    // Merge, drop duplicate URLs, keep it short so the prompt stays small.
    const seen = new Set<string>();
    const merged = [...overview, ...news].filter((r) => {
      if (seen.has(r.url)) return false;
      seen.add(r.url);
      return true;
    });

    const sources = merged.slice(0, 8).map((r, i): Source => ({
      n: i + 1,
      title: r.title,
      url: r.url,
      snippet: r.content.slice(0, 600),
      kind: newsUrls.has(r.url) ? "news" : "overview",
    }));
    return { sources, ok: sources.length > 0 };
  } catch (err) {
    console.error("research failed:", err instanceof Error ? err.message : err);
    // Research being down should not stop the brief: generate from the job description alone.
    return { sources: [], ok: false };
  }
}
