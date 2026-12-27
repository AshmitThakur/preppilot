import { describe, expect, it } from "vitest";
import { bestFacts, checkFacts, companyLines, resultsHeadline, type Company } from "./company";
import { buildPrompt } from "./prompt";
import type { Source } from "./research";
import { aiFacts } from "./test-brief";

const page = (n: number, snippet: string, more: Partial<Source> = {}): Source => ({
  n, title: `Page ${n}`, url: `https://example.com/${n}`, snippet, kind: "overview", ...more,
});

/** Like the real search results for Blinkit: old pages say Zomato, and new ones say Eternal. */
const sources = [
  page(1, "Blinkit is a grocery platform. Current number of employees 4,200."),
  page(2, "Blinkit is owned by Zomato Limited, which bought it in 2022 for about $568 million."),
  page(3, "Blinkit's parent Eternal Limited (formerly Zomato) runs quick commerce."),
  page(4, "Blinkit's main competitors are Zepto, Swiggy Instamart and BigBasket."),
  page(5, "Eternal's Q2 FY27 revenue rose to ₹24,138 crore and net profit to ₹125 crore. Blinkit made ₹184 crore.", { kind: "results", date: "2026-10-21" }),
  page(6, "Blinkit opened 200 stores.", { kind: "news", date: "2026-12-01" }),
];
const check = (facts: Company) => checkFacts(aiFacts(facts), sources, "Blinkit");
const problem = (facts: Company) => check(facts).problems.join();

describe("company facts", () => {
  it("keeps facts that their source backs up", () => {
    const facts: Company = {
      results: { text: "Eternal: Q2 FY2027 revenue of ₹24,138 crore and net profit of ₹125 crore.", source: 5 },
      owner: { text: "Eternal (formerly Zomato)", source: 3 },
      stage: { text: "Bought by Zomato in 2022", source: 2 },
      size: { text: "About 4200", source: 1 },
      competitors: { text: "Zepto, Swiggy Instamart, BigBasket", source: 4 },
    };
    expect(check(facts)).toEqual({ checked: facts, problems: [] });
  });

  it("leaves out an employee count with no source, a wrong one, or one from a page that isn't about employees", () => {
    expect(check({ size: { text: "About 5,000", source: 0 } }).checked).toEqual({});
    expect(problem({ size: { text: "About 5,000", source: 1 } })).toBe("company.size: source 1 doesn't say 5000");
    expect(problem({ size: { text: "About 200", source: 6 } })).toBe("company.size: source 6 isn't about employees");
  });

  it("leaves out a source number that doesn't exist, unless another page says all of it", () => {
    expect(problem({ stage: { text: "Listed in Mumbai", source: 99 } })).toBe("company.stage: there is no source 99");
    expect(check({ owner: { text: "Eternal (formerly Zomato)", source: 99 } }).checked.owner?.source).toBe(3);
  });

  it("asks again when the owner's name is only on old pages", () => {
    expect(problem({ owner: { text: "Zomato Limited", source: 2 } })).toMatch(/no dated source mentions "Zomato Limited"/);
    expect(problem({ owner: { text: "Eternal (formerly Zomato)", source: 3 } })).toBe("");
  });

  it.each(["Private", "IPO papers filed in 2026", "Zepto, Swiggy, BigBasket, Eternal, Zomato"])("doesn't take %j as an owner", (text) => {
    expect(check({ owner: { text, source: 4 } }).checked).toEqual({});
  });

  it("does take 'Tata Sons Private Limited' as an owner", () => {
    const tata = [page(1, "TCS is owned by Tata Sons Private Limited.")];
    const facts = aiFacts({ owner: { text: "Tata Sons Private Limited", source: 1 } });
    expect(checkFacts(facts, tata, "TCS").checked.owner?.text).toBe("Tata Sons Private Limited");
  });

  it("drops only the rivals the source doesn't name", () => {
    expect(check({ competitors: { text: "Zepto, Netflix and BigBasket", source: 4 } }).checked.competitors?.text).toBe("Zepto, BigBasket");
    expect(check({ competitors: { text: "Netflix", source: 4 } }).checked).toEqual({});
  });

  it("shows no results without a date, a number, or the right quarter", () => {
    expect(problem({ results: { text: "It sold for $568 million", source: 2 } })).toBe("company.results: source 2 has no date");
    expect(problem({ results: { text: "Eternal's profit rose", source: 5 } })).toBe("company.results: there is no number in it");
    expect(problem({ results: { text: "Eternal's Q3 net profit was ₹125 crore", source: 5 } })).toBe("company.results: source 5 doesn't say 3");
  });

  it("treats 'Not found' as empty", () => {
    expect(check({ stage: { text: "Not found in research", source: 1 } })).toEqual({ checked: {}, problems: [] });
  });

  it("keeps what was right the first time", () => {
    const first = check({ owner: { text: "Eternal (formerly Zomato)", source: 3 }, size: { text: "4,200", source: 1 } });
    const second = check({ owner: { text: "Zomato Limited", source: 2 }, stage: { text: "Bought in 2022", source: 2 } });
    expect(bestFacts(first, second)).toMatchObject({ owner: { source: 3 }, size: { source: 1 }, stage: { source: 2 } });
  });
});

it("can fall back on the headline of the latest results", () => {
  const headline = (title: string, more: Partial<Source> = {}) => resultsHeadline([page(1, "", { title, kind: "results", date: "2026-10-21", ...more })]).results?.text;
  expect(headline("Eternal Q2 results: Net profit jumps to ₹125 crore - The Daily")).toBe("Eternal Q2 results: Net profit jumps to ₹125 crore");
  expect(headline("What Eternal's order numbers say about Q2")).toBeUndefined();
  expect(headline("Blinkit's profit rises 40%", { kind: "overview" })).toBeUndefined();
});

it("still shows briefs made before facts had sources", () => {
  const lines = companyLines({ summary: "Sells groceries", customers: "Shoppers", stage: "5,000 people" });
  expect(lines.map((l) => [l.text, l.source])).toEqual([["Sells groceries", undefined], ["Shoppers", undefined], ["5,000 people", undefined]]);
});

it("tells the AI the date of news and results", () => {
  const prompt = buildPrompt({ company: "Blinkit", jobDescription: "Build things", resumeText: null, sources });
  expect(prompt).toContain("[5] (results, 2026-10-21)");
  expect(prompt).toContain("[1] (about the company)");
});
