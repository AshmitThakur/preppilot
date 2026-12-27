import { FACTS, type Fact } from "./facts";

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
export function rowsNeeded(columns: number): number {
  return 1 + Math.max(...FACTS.map((fact) => toLines(fact.text, columns).length));
}

/** Every letter on the board, row by row, with spaces filling the gaps. No fact gives an empty board. */
export function toLetters(fact: Fact | undefined, columns: number, rows: number): string[] {
  const lines = fact ? [fact.kind.toUpperCase(), ...toLines(fact.text, columns)] : [];
  return Array.from({ length: rows }, (_, row) => (lines[row] ?? "").padEnd(columns)).flatMap((line) => [...line]);
}

/** A copy in random order. Each step swaps one item with a random one before it, so every order is equally likely. */
export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
