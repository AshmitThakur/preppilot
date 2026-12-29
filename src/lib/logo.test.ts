import { describe, expect, it } from "vitest";
import { airportCode, companySite, logoUrl } from "./logo";

describe("airportCode", () => {
  it.each([
    ["Swiggy", "SWG"],
    ["Razorpay", "RZR"],
    ["Titan", "TTN"],
    ["CRED", "CRD"],
    ["Zoho", "ZOH"],
    ["Ola", "OLA"],
    ["3M", "3M"],
    ["Acme Pay", "ACP"],
    ["Tata Steel Ltd", "TTS"],
    ["Larsen & Toubro", "LRT"],
    ["McDonald's", "MCD"],
    ["Tata Consultancy Services", "TCS"],
    ["Teach For India", "TFI"],
    ["Bank of America", "BOA"],
    ["State Bank of India", "SBI"],
    ["Titan Company Pvt. Ltd.", "TTC"],
  ])("%s is %s", (company, code) => expect(airportCode(company)).toBe(code));

  it("never gives a rude code", () => {
    expect(airportCode("Nagarro")).toBe("NAG");
    expect(airportCode("Shutterstock")).toBe("SHU");
    expect(airportCode("Titus")).not.toBe("TIT");
  });

  it("keeps Hindi letters whole, and copes with nothing", () => {
    expect(airportCode("ज़ोमैटो")).toBe("ज़ोमैटो");
    expect(airportCode("")).toBe("");
    expect(airportCode("!!!")).toBe("");
  });
});

describe("companySite", () => {
  const source = (n: number, url: string) => ({ n, url });
  const about = (n: number) => ({ about: { text: "It makes things", source: n } });

  it("uses an address in the job post", () => {
    expect(companySite({ company: "Razorpay", post: "Apply at https://razorpay.com/jobs or write to jobs@razorpay.com." })).toBe("razorpay.com");
    expect(companySite({ company: "Titan", post: "Mail careers@titancompany.in" })).toBe("titancompany.in");
    expect(companySite({ company: "Tata Steel", post: "See www.tata-steel.co.in" })).toBe("tata-steel.co.in");
  });

  it("doesn't mistake a missing space for an address", () => {
    expect(companySite({ company: "Slice", post: "Come and join Slice.It is a great place" })).toBeNull();
  });

  it("uses a page the brief quotes, for a fact or for news", () => {
    const sources = [source(1, "https://economictimes.com/zerodha"), source(2, "https://newsroom.cred.club/story")];
    expect(companySite({ company: "CRED", sources, facts: about(2) })).toBe("cred.club");
    expect(companySite({ company: "CRED", sources, news: [{ source: 2 }] })).toBe("cred.club");
  });

  it("isn't sure when the search only found the page", () => {
    expect(companySite({ company: "Titan", sources: [source(1, "https://titan.com"), source(2, "https://livemint.com/titan")], facts: about(2) })).toBeNull();
  });

  it("isn't sure when two websites have the name", () => {
    const sources = [source(1, "https://www.titan.co.in/about"), source(2, "https://titan.com")];
    expect(companySite({ company: "Titan", sources, facts: about(1) })).toBeNull();
    expect(companySite({ company: "Titan", post: "titan: https://titan.com https://titan.co.in" })).toBeNull();
  });

  it("never takes a page that somebody else hosts, or a name that only looks similar", () => {
    for (const url of ["https://postman.github.io/docs", "https://postman.medium.com/x", "https://postman-reviews.com", "https://boards.greenhouse.io/postman", "https://notpostman.com", "https://postman.com.evil.io"]) {
      expect(companySite({ company: "Postman", sources: [source(1, url)], facts: about(1) })).toBeNull();
      expect(companySite({ company: "Postman", post: `Apply: ${url}` })).toBeNull();
    }
  });

  it("copes with old briefs and broken ones", () => {
    const old = { summary: "Makes things", customers: "Shops", stage: "Series B" };
    expect(companySite({ company: "CRED", sources: [source(1, "https://cred.club")], facts: old, news: [{ source: 1 }] })).toBe("cred.club");
    expect(companySite({ company: "CRED", sources: [source(1, "not a url")], facts: null, news: null, post: null })).toBeNull();
    expect(companySite({ company: "", post: "https://example.com" })).toBeNull();
    const broken = { ...old, stage: null } as never;
    expect(companySite({ company: "CRED", sources: [source(1, "https://cred.club")], facts: broken, news: [{ source: 1 }] })).toBe("cred.club");
  });
});

describe("logoUrl", () => {
  it("asks by website, and wants to be told when there is no logo", () => {
    const url = new URL(logoUrl("cred.club", "pk_test")!);
    expect(url.pathname).toBe("/cred.club");
    expect(url.searchParams.get("fallback")).toBe("404");
    expect(url.searchParams.get("redirect")).toBe("404");
  });

  it("gives nothing without a key, so the code is shown", () => {
    expect(logoUrl("cred.club", "")).toBeNull();
  });
});
