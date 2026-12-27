import { describe, expect, it } from "vitest";
import { companyLines } from "./company";
import type { Dossier } from "./schema";
import type { Source } from "./research";
import { MIN_QUESTIONS } from "./questions";
import { templateDossier } from "./template";

function source(n: number, kind: Source["kind"], snippet = "Some text"): Source {
  return { n, title: `Title ${n}`, url: `https://example.com/${n}`, snippet, kind };
}

function make(sources: Source[], jobDescription = "Build things") {
  return templateDossier({ company: "Acme", jobDescription, sources });
}

const about = ({ company }: Pick<Dossier, "company">) => companyLines(company)[0].text;

describe("templateDossier", () => {
  it("has as many questions as an AI brief", () => {
    expect(make([]).questions.length).toBeGreaterThanOrEqual(MIN_QUESTIONS);
  });

  it("has no company facts when there is no research", () => {
    expect(make([]).company).toEqual({});
  });

  it("says where the company text comes from, and never takes it from the news", () => {
    expect(make([source(1, "news"), source(2, "overview")]).company).toEqual({ about: { text: "Some text", source: 2 } });
  });

  it("lists only news, at most 3, and keeps the source numbers", () => {
    const sources = [source(1, "overview"), source(2, "news"), source(3, "news"), source(4, "news"), source(5, "news")];
    expect(make(sources).news.map((n) => n.source)).toEqual([2, 3, 4]);
    expect(make([source(1, "overview")]).news).toEqual([]);
  });

  it("removes Markdown but keeps C# and #1", () => {
    const snippet = "# Acme\n**Acme** is the #1 [payments app](https://example.com) in C# and `Go`.\n- Fast";
    expect(about(make([source(1, "overview", snippet)]))).toBe(
      "Acme Acme is the #1 payments app in C# and Go. Fast",
    );
  });

  it("cuts long text at a space", () => {
    const { company, role } = make([source(1, "overview", "wonderful ".repeat(60))], "responsible ".repeat(60));
    expect(about({ company })).toMatch(/ wonderful\.\.\.$/);
    expect(role).toMatch(/ responsible\.\.\.$/);
    expect(about({ company }).length).toBeLessThanOrEqual(303);
  });
});
