import { describe, expect, it } from "vitest";
import type { Source } from "./research";
import { DossierSchema } from "./schema";
import { templateDossier } from "./template";

function source(n: number, kind: Source["kind"], snippet = "Some text"): Source {
  return { n, title: `Title ${n}`, url: `https://example.com/${n}`, snippet, kind };
}

function make(sources: Source[], jobDescription = "Build things") {
  return templateDossier({ company: "Acme", jobDescription, sources });
}

describe("templateDossier", () => {
  it("always matches the schema, even with no research", () => {
    expect(DossierSchema.safeParse(make([])).success).toBe(true);
    expect(DossierSchema.safeParse(make([source(1, "overview")])).success).toBe(true);
  });

  it("says so when there is no research", () => {
    expect(make([]).company.summary).toBe("Not found in research");
  });

  it("lists only news, at most 3, and keeps the source numbers", () => {
    const sources = [source(1, "overview"), source(2, "news"), source(3, "news"), source(4, "news"), source(5, "news")];
    expect(make(sources).news.map((n) => n.source)).toEqual([2, 3, 4]);
    expect(make([source(1, "overview")]).news).toEqual([]);
  });

  it("removes Markdown but keeps C# and #1", () => {
    const snippet = "# Acme\n**Acme** is the #1 [payments app](https://example.com) in C# and `Go`.\n- Fast";
    expect(make([source(1, "overview", snippet)]).company.summary).toBe(
      "Acme Acme is the #1 payments app in C# and Go. Fast",
    );
  });

  it("cuts long text at a space", () => {
    const { company, role } = make([source(1, "overview", "wonderful ".repeat(60))], "responsible ".repeat(60));
    expect(company.summary).toMatch(/ wonderful\.\.\.$/);
    expect(role).toMatch(/ responsible\.\.\.$/);
    expect(company.summary.length).toBeLessThanOrEqual(303);
  });
});
