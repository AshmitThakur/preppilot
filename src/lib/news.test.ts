import { describe, expect, it } from "vitest";
import { isListPage, isOwnSite, pickNew, pickNews, pickResults } from "./news";

const now = new Date("2026-12-27T00:00:00Z");
const page = (url: string, title: string, published_date: string | null = "Fri, 18 Dec 2026 10:00:00 GMT") => ({ url, title, content: "", published_date });
const picked = (company: string, ...pages: ReturnType<typeof page>[]) => pickNews(company, pages, now).map((p) => p.title);

describe("isListPage", () => {
  it.each([
    ["https://economictimes.indiatimes.com/topic/razorpay", "razorpay", true],
    ["https://www.autobound.ai/companies/cred", "CRED News 2026 - 61 Dated Updates | Autobound", true],
    ["https://news.abplive.com/x/groww", "Groww: Latest News, Photos and Videos on Groww", true],
    ["https://newsroom.cred.club", "CRED Newsroom", true],
    ["https://inc42.com/buzz/zerodha-introduces-esops", "Zerodha Introduces ESOPs Worth Around $28 Mn", false],
    ["https://razorpay.com/newsroom/razorpay-announces-esop", "Razorpay announces its 4th ESOP buyback", false],
    ["https://www.deloitte.com/us/en/about/press-room/deloitte-launches-risk-clarity.html", "Deloitte Launches Risk Clarity", false],
  ])("%s", (url, title, expected) => expect(isListPage(url, title)).toBe(expected));
});

it("knows the company's own site", () => {
  expect(isOwnSite("https://newsroom.cred.club/a", "CRED")).toBe(true);
  expect(isOwnSite("https://www.titancompany.in/a", "Titan")).toBe(true);
  expect(isOwnSite("https://www.apollohospitals.com/a", "Apollo Hospitals Ltd.")).toBe(true);
  expect(isOwnSite("https://www.titanminingcorp.com/a", "Titan")).toBe(false);
});

describe("pickNews", () => {
  it("drops old, undated and unrelated pages", () => {
    expect(
      picked(
        "Groww",
        page("https://inc42.com/a", "Groww buys Fisdom", "Tue, 04 Mar 2025 10:00:00 GMT"),
        page("https://inc42.com/b", "Groww opens a GIFT City unit", null),
        page("https://inc42.com/c", "Zerodha starts a bank"),
        page("https://inc42.com/d", "Groww crosses 5 crore accounts"),
      ),
    ).toEqual(["Groww crosses 5 crore accounts"]);
  });

  it("drops share price stories", () => {
    expect(picked("Titan", page("https://www.moneycontrol.com/a", "Titan Company shares fall 2.13% in today's session"))).toEqual([]);
  });

  it("puts the company's own site and known outlets first", () => {
    expect(
      picked(
        "Deloitte",
        page("https://random.io/a", "Deloitte wins a design award"),
        page("https://www.deloitte.com/us/en/press-room/risk", "Deloitte launches Risk Clarity"),
      ),
    ).toEqual(["Deloitte launches Risk Clarity", "Deloitte wins a design award"]);
  });

  it("keeps one copy of a story that several outlets wrote up", () => {
    expect(
      picked(
        "CRED",
        page("https://entrackr.com/a", "CRED reports Rs 2,846 Cr revenue and Rs 159 Cr operating loss in FY26"),
        page("https://inc42.com/a", "CRED Slashes FY26 Operating Loss 46% To ₹159 Cr, Revenue Up 4%"),
        page("https://timesofindia.indiatimes.com/a", "CRED launches 'Circle by CRED' in Beta, a mentorship network"),
      ),
    ).toHaveLength(2);
  });
});

it("finds only stories the brief doesn't have", () => {
  const known = [{ url: "https://inc42.com/a", title: "CRED Slashes FY26 Operating Loss 46% To ₹159 Cr, Revenue Up 4%" }];
  const pages = [
    page("https://inc42.com/a", "CRED opens an office in Pune"), // the same page, with a new title
    page("https://entrackr.com/a", "CRED reports Rs 2,846 Cr revenue and Rs 159 Cr operating loss in FY26"),
    page("https://entrackr.com/b", "CRED launches a mentorship network", "Mon, 02 Nov 2026 10:00:00 GMT"), // older than the brief
    page("https://geo.sig.ai/brands/cred", "CRED revenue and market share 2026"), // not a known outlet
    page("https://www.livemint.com/a", "Cred gets RBI approval to acquire NBFC Newtap", "Sat, 26 Dec 2026 10:00:00 GMT"),
  ];
  expect(pickNew("CRED", pages, known, "2026-12-15", now).map((p) => p.url)).toEqual(["https://www.livemint.com/a"]);
});

describe("pickResults", () => {
  const story = (host: string, title: string, date: string, content = "Blinkit made ₹184 crore") => ({ url: `https://${host}/a-${title.length}`, title, content, published_date: date });
  const titles = (...pages: ReturnType<typeof story>[]) => pickResults("Blinkit", pages, now).map((p) => p.title);

  it("puts the latest results first, and the story with revenue and profit before the others", () => {
    expect(
      titles(
        story("livemint.com", "Eternal Q4 results", "2026-04-28", "Blinkit: revenue ₹17,000 crore, net profit ₹90 crore"),
        story("cnbctv18.com", "Eternal Q2 results in charts", "2026-10-22"),
        story("moneycontrol.com", "Eternal Q2 results: profit doubles", "2026-10-21", "Blinkit's parent: revenue ₹24,138 crore, net profit ₹125 crore"),
      ),
    ).toEqual(["Eternal Q2 results: profit doubles", "Eternal Q2 results in charts", "Eternal Q4 results"]);
  });

  it("leaves out old results, share prices, social posts, other companies and stories without numbers", () => {
    expect(
      titles(
        story("livemint.com", "Eternal Q1 results", "2025-05-01"),
        story("livemint.com", "Eternal share price today: Q2 results", "2026-10-21"),
        story("linkedin.com", "Blinkit revenue doubles", "2026-10-21"),
        story("livemint.com", "Zepto revenue doubles", "2026-10-21", "Zepto made ₹500 crore"),
        story("livemint.com", "Blinkit profit rises", "2026-10-21", "Blinkit did well"),
      ),
    ).toEqual([]);
  });
});
