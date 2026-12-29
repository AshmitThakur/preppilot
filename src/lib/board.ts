import type { Fact } from "./facts"; // only the type: the brief page uses these tiles too, and doesn't need the facts

/** Letters across the board: fewer on a phone, so they stay big enough to read. */
export const PHONE_COLUMNS = 18;
export const WIDE_COLUMNS = 32;

/** Splits text into capital-letter lines that fit the board, without breaking a word. */
export function toLines(text: string, columns: number): string[] {
  const lines: string[] = [];
  for (const word of text.toUpperCase().split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= columns) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Room for the longest fact, so the board never changes size: one line for the kind, the rest for the text. */
export function rowsNeeded(facts: Fact[], columns: number): number {
  return 1 + Math.max(...facts.map((fact) => toLines(fact.text, columns).length));
}

/** Every letter on the board, row by row, with spaces filling the gaps. No fact gives an empty board. */
export function toLetters(fact: Fact | undefined, columns: number, rows: number): string[] {
  return fill(fact ? [fact.kind.toUpperCase(), ...toLines(fact.text, columns)] : [], columns, rows);
}

const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" }); // keeps Hindi letters and their signs together

/** One letter for each tile. What doesn't fit is left off. */
function fill(lines: string[], columns: number, rows: number): string[] {
  return Array.from({ length: rows }, (_, row) => {
    const letters = [...graphemes.segment(lines[row] ?? "")].map((g) => g.segment);
    return Array.from({ length: columns }, (_, i) => letters[i] ?? " ");
  }).flat();
}

/**
 * What somebody told us, for the boarding pass. A long name gets more and smaller tiles, so it still fits.
 * `rows` is how many lines there is room for.
 */
export function wordsToLetters(words: string, columns: number, rows: number): { letters: string[]; columns: number } {
  const lines = words.split("\n").map((line) => line.trim()).filter(Boolean);
  const wide = rows === 1 ? Math.max(columns, Math.min(words.trim().length, WIDE_COLUMNS)) : columns;
  const wrapped = lines.flatMap((line) => toLines(line, wide));
  return { letters: fill(wrapped, wide, rows === 1 ? Math.max(1, wrapped.length) : rows), columns: wide };
}

/** Random letters for a board that is still looking. No vowels, so they can never spell a name or a word. */
const CONSONANTS = "BCDFGHJKLMNPQRSTVWXZ";
export const randomLetter = () => CONSONANTS[Math.floor(Math.random() * CONSONANTS.length)];

/** A copy in random order. Each step swaps one item with a random one before it, so every order is equally likely. */
export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
