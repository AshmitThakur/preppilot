import { describe, expect, it } from "vitest";
import { PHONE_COLUMNS, rowsNeeded, shuffle, toLetters, toLines, WIDE_COLUMNS } from "./board";
import { FACTS } from "./facts";

describe("the facts", () => {
  it("are all different, with at least 40, and some of every kind", () => {
    expect(FACTS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(FACTS.map((fact) => fact.text)).size).toBe(FACTS.length);
    for (const kind of ["Startup story", "Job market", "Interview tip", "Odd fact"]) {
      expect(FACTS.filter((fact) => fact.kind === kind).length).toBeGreaterThanOrEqual(8);
    }
  });

  it.each(FACTS)("has a source and fits the board: $text", ({ text, source, url, year }) => {
    expect(source).not.toBe("");
    expect(new URL(url).protocol).toBe("https:");
    expect(year).toBeGreaterThan(2000);
    expect(text.length).toBeLessThanOrEqual(105); // short enough to read in 6 seconds
    expect(text).toMatch(/^[\w .,:?'"%$-]+$/); // only plain characters, one per tile
    for (const line of toLines(text, PHONE_COLUMNS)) expect(line.length).toBeLessThanOrEqual(PHONE_COLUMNS);
  });
});

describe("the board", () => {
  it("wraps whole words", () => {
    expect(toLines("A day on Venus is longer", 9)).toEqual(["A DAY ON", "VENUS IS", "LONGER"]);
  });

  it.each([PHONE_COLUMNS, WIDE_COLUMNS])("stays the same size for every fact at %i columns", (columns) => {
    const rows = rowsNeeded(columns);
    for (const fact of [undefined, ...FACTS]) expect(toLetters(fact, columns, rows)).toHaveLength(columns * rows);
  });

  it("shuffles without losing or repeating a fact", () => {
    const shuffled = shuffle(FACTS);
    expect(shuffled).toHaveLength(FACTS.length);
    expect(new Set(shuffled)).toEqual(new Set(FACTS));
    expect(shuffled).not.toEqual(FACTS);
  });
});
