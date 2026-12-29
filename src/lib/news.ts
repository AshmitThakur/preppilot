/**
 * Chooses which news pages the brief may use. The search finds up to 20 pages, and many of them are lists of
 * headlines, share prices, copies of the same story, or about another company with the same name.
 */
export type NewsPage = { title: string; url: string; content: string; published_date?: string | null; raw_content?: string | null };

const MAX_NEWS = 5;
const ENOUGH_NEWS = 3; // with this many from known places, other sites aren't needed
export const NEWS_MONTHS = 6;

/** Well-known news outlets. The search prefers them, and so does `pickNews`. */
export const OUTLETS = [
  "economictimes.com", "indiatimes.com", "etnownews.com", "livemint.com", "business-standard.com", "thehindu.com",
  "thehindubusinessline.com", "moneycontrol.com", "indianexpress.com", "hindustantimes.com", "ndtv.com", "ndtvprofit.com",
  "financialexpress.com", "businesstoday.in", "cnbctv18.com", "deccanherald.com", "telegraphindia.com", "theprint.in",
  "outlookbusiness.com", "ptinews.com", "inc42.com", "yourstory.com", "entrackr.com", "the-ken.com", "medianama.com",
  "vccircle.com", "reuters.com", "apnews.com", "bloomberg.com", "ft.com", "wsj.com", "nytimes.com", "bbc.com", "bbc.co.uk",
  "theguardian.com", "cnbc.com", "forbes.com", "forbesindia.com", "fortune.com", "fortuneindia.com", "businessinsider.com",
  "techcrunch.com", "theverge.com", "wired.com", "theregister.com", "zdnet.com", "venturebeat.com", "axios.com",
];

/** The first day that still counts as recent, as YYYY-MM-DD. */
export const newsStart = (now = new Date()) => monthsAgo(NEWS_MONTHS, now);

function monthsAgo(months: number, now: Date): string {
  const start = new Date(now);
  start.setUTCMonth(start.getUTCMonth() - months);
  return start.toISOString().slice(0, 10);
}

/** "Zerodha: Latest News, Photos and Videos" is a list, not a story. What it shows today is gone tomorrow. */
export function isListPage(url: string, title: string): boolean {
  const path = URL.canParse(url) ? new URL(url).pathname : "";
  return (
    path === "/" ||
    /\/(topics?|tags?|about|companies|company|company-notices|dossier|brandpedia|stocksupdate|c)\/[^/]*\/?$/i.test(path) ||
    /\/(news|newsroom|press|media-contacts|latest-news)\/?(\.html?)?$|\/page-\d+/i.test(path) ||
    /latest (\S+ )?(news|articles|updates)|news (and|&|,) ?(funding|updates|videos|press)|news headlines|news updates|dated (updates|events)|in the (news|press)$|newsroom$|announcements\/notices|app news|company profile|page not found/i.test(title)
  );
}

const SOCIAL = /(^|\.)(x|twitter|linkedin|facebook|instagram|youtube|reddit|medium|quora)\.com$/;
const SHARE_PRICE = /share price|shares? (rise|fall|jump|drop|slip|surge|gain|up|down)s?\b|stocks? to watch|stock price|results? (date|preview)/i;

/** "Titan Company Pvt Ltd" -> "titan company" */
export const plainName = (company: string) =>
  company.toLowerCase().replace(/\b(pvt|private|ltd|limited|inc|llp|corp|corporation)\b\.?/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Whether a text mentions the company at all. */
export const namesCompany = (text: string, company: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").includes(plainName(company));

const hostOf = (url: string) => (URL.canParse(url) ? new URL(url).hostname.toLowerCase() : "");

/** razorpay.com and newsroom.cred.club are the company's own. razorpay-reviews.com isn't. */
export function isOwnSite(url: string, company: string): boolean {
  const name = plainName(company).replace(/ /g, "");
  return hostOf(url).split(".").slice(0, -1).some((part) => part === name || part === `${name}company`);
}

export const isOutlet = (url: string) => OUTLETS.some((site) => hostOf(url) === site || hostOf(url).endsWith(`.${site}`));

/** Posts by anyone about anything. Not good enough for a fact. */
export const isSocial = (url: string) => SOCIAL.test(hostOf(url));

const isTrusted = (url: string, company: string) => isOwnSite(url, company) || isOutlet(url);

/** The words of a headline without the site's name, cut short so "losses" and "loss" match. */
const headlineWords = (title: string, company: string) => {
  const name = new Set(plainName(company).split(" "));
  const words = title.split(/ [|–—-] /)[0].toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(words.filter((w) => !name.has(w) && w.length > 2 && !["and", "the", "for", "with", "its"].includes(w)).map((w) => w.slice(0, 4)));
};

/** Two outlets often write up the same story, so half the words are the same. */
function sameStory(a: Set<string>, b: Set<string>): boolean {
  const shared = [...a].filter((w) => b.has(w)).length;
  return shared >= 2 && shared >= Math.min(a.size, b.size) / 2;
}

/**
 * Stories the brief doesn't have yet: not older than `since`, not the same page, and not the same story again.
 * No AI looks at these, so only the company's own site and known outlets count.
 */
export function pickNew<T extends NewsPage>(company: string, pages: T[], known: { title: string; url: string }[], since: string, now = new Date()): T[] {
  const urls = new Set(known.map((k) => k.url));
  const stories = known.map((k) => headlineWords(k.title, company));
  const unseen = pages.filter(
    (p) =>
      !urls.has(p.url) &&
      isTrusted(p.url, company) &&
      Date.parse(p.published_date ?? "") >= Date.parse(since) &&
      !stories.some((words) => sameStory(words, headlineWords(p.title, company))),
  );
  return pickNews(company, unseen, now);
}

/** Up to five recent stories about the company: its own site and known outlets first, each story once. */
export function pickNews<T extends NewsPage>(company: string, pages: T[], now = new Date()): T[] {
  const start = Date.parse(newsStart(now));
  const good = pages.filter((p) => {
    const date = Date.parse(p.published_date ?? "");
    return date >= start && namesCompany(`${p.title} ${p.content}`, company) && !isListPage(p.url, p.title) && !SHARE_PRICE.test(p.title) && !isSocial(p.url);
  });

  const trusted = good.filter((p) => isTrusted(p.url, company));
  const others = good.filter((p) => !trusted.includes(p));
  const picked: { page: T; words: Set<string> }[] = [];
  const add = (from: T[], max: number) => {
    for (const page of from) {
      const words = headlineWords(page.title, company);
      if (picked.length < max && !picked.some((p) => sameStory(p.words, words))) picked.push({ page, words });
    }
  };
  add(trusted, MAX_NEWS);
  add(others, ENOUGH_NEWS);
  return picked.map((p) => p.page);
}

const RESULTS_MONTHS = 18; // many companies only report once a year
const RESULTS = /results?\b|revenue|profit|loss|earnings|income|turnover|\bQ[1-4]|\bFY ?\d/i;

/** The first day financial results may come from, as YYYY-MM-DD. */
export const resultsStart = (now = new Date()) => monthsAgo(RESULTS_MONTHS, now);

const HAS_FIGURES = [/revenue|income|turnover/i, /net (profit|loss)|profit after tax|\bPAT\b/i];
const SAME_ROUND = 45 * 24 * 60 * 60 * 1000; // stories this close together are about the same results

/**
 * Up to three stories about the company's financial results, or its parent's. The latest results come first, and
 * among those the stories that give both revenue and profit.
 */
export function pickResults<T extends NewsPage>(company: string, pages: T[], now = new Date()): T[] {
  const start = Date.parse(resultsStart(now));
  const when = (p: T) => Date.parse(p.published_date ?? "");
  const good = pages.filter(
    (p) =>
      when(p) >= start &&
      RESULTS.test(p.title) &&
      /\d/.test(p.content) &&
      namesCompany(`${p.title} ${p.content}`, company) &&
      !isListPage(p.url, p.title) &&
      !SHARE_PRICE.test(p.title) &&
      !isSocial(p.url),
  );
  const trusted = good.filter((p) => isTrusted(p.url, company));
  const chosen = trusted.length ? trusted : good;
  const newest = Math.max(...chosen.map(when));
  const isLatest = (p: T) => Number(newest - when(p) < SAME_ROUND);
  const figures = (p: T) => HAS_FIGURES.filter((figure) => figure.test(`${p.title} ${p.content}`)).length;
  return chosen.sort((a, b) => isLatest(b) - isLatest(a) || figures(b) - figures(a) || when(b) - when(a)).slice(0, 3);
}
