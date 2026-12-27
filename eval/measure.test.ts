import { describe, expect, it } from "vitest";
import { backed, isSpecific, siteKind } from "./measure";
import { plan } from "./plan";

describe("backed", () => {
  const source = "Razorpay raises $375 million at a $7.5 billion valuation, led by Lone Pine Capital";
  it("accepts a claim in other words, and rejects a wrong number or a new story", () => {
    expect(backed("Razorpay raised $375 million, led by Lone Pine Capital.", source)).toBe(true);
    expect(backed("Razorpay raised $475 million, led by Lone Pine Capital.", source)).toBe(false);
    expect(backed("Razorpay opened an office in Singapore for card payments.", source)).toBe(false);
  });
});

describe("isSpecific", () => {
  it("needs a word that few other jobs use", () => {
    expect(isSpecific("How would you find mismatched settlements in the refund table?", "razorpay")).toBe(true);
    expect(isSpecific("How do you handle a tight deadline?", "razorpay")).toBe(false);
  });
});

describe("siteKind", () => {
  it("knows the company's own site and sites inside a known outlet", () => {
    expect(siteKind("https://razorpay.com/newsroom", "razorpay")).toBe("own site");
    expect(siteKind("https://economictimes.indiatimes.com/a", "razorpay")).toBe("known outlet");
    expect(siteKind("https://www.msn.com/a", "razorpay")).toBe("collector");
    expect(siteKind("https://notrazorpay.com/a", "razorpay")).toBe("other");
  });
});

describe("plan", () => {
  it("never mixes the held-back jobs with the others", () => {
    const ids = (held: boolean) => new Set(plan(held).map((c) => c.job.id));
    expect([ids(false).size, ids(true).size]).toEqual([14, 6]);
    expect([...ids(true)].some((id) => ids(false).has(id))).toBe(false);
  });
});
