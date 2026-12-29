import { describe, expect, it } from "vitest";
import { PHONE_COLUMNS, randomLetter, rowsNeeded, shuffle, toLetters, toLines, WIDE_COLUMNS, wordsToLetters } from "./board";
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
    const rows = rowsNeeded(FACTS, columns);
    for (const fact of [undefined, ...FACTS]) expect(toLetters(fact, columns, rows)).toHaveLength(columns * rows);
  });

  it("shuffles without losing or repeating a fact", () => {
    const shuffled = shuffle(FACTS);
    expect(shuffled).toHaveLength(FACTS.length);
    expect(new Set(shuffled)).toEqual(new Set(FACTS));
    expect(shuffled).not.toEqual(FACTS);
  });
});

describe("the boarding pass while it fills in", () => {
  const show = (words: string, columns: number, rows: number) => {
    const { letters, columns: wide } = wordsToLetters(words, columns, rows);
    expect(letters.length % wide).toBe(0);
    return Array.from({ length: letters.length / wide }, (_, row) => letters.slice(row * wide, (row + 1) * wide).join("").trimEnd());
  };

  it("shows a short name on one row, and nothing when it wasn't found", () => {
    expect(show("Blinkit", 12, 1)).toEqual(["BLINKIT"]);
    expect(show("", 12, 1)).toEqual([""]);
  });

  it("makes room for a long name instead of cutting it", () => {
    expect(show("Tata Consultancy Services", 12, 1)).toEqual(["TATA CONSULTANCY SERVICES"]);
    expect(show("Senior Software Development Engineer in Test", 18, 1)).toEqual(["SENIOR SOFTWARE DEVELOPMENT", "ENGINEER IN TEST"]);
  });

  it("starts each thing they want on a new row, and leaves off what doesn't fit", () => {
    expect(show("SQL and Excel\n\nBased in Gurgaon\nTwo years", 18, 2)).toEqual(["SQL AND EXCEL", "BASED IN GURGAON"]);
  });

  it("keeps a Hindi letter and its sign on one tile", () => {
    expect(wordsToLetters("हिंदी", 12, 1).letters.filter((letter) => letter !== " ")).toHaveLength(2);
  });

  it("flips only to letters that can't spell a word", () => {
    const seen = new Set(Array.from({ length: 2000 }, randomLetter));
    expect(seen.size).toBe(20);
    for (const letter of seen) expect(letter).toMatch(/^[B-DF-HJ-NP-TV-XZ]$/);
  });
});
