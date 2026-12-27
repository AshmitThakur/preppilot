import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Dossier } from "../src/lib/schema";
import type { RunInfo } from "../src/lib/generate";
import type { Source } from "../src/lib/research";

/** What is saved for each brief. The folders are ignored by git, because they hold text from other sites. */
export type Saved = {
  id: string;
  jobId: string;
  resume: string;
  run: number;
  dossier: Dossier;
  sources: Source[];
  info: RunInfo;
  searchMs: number;
  dates: Record<string, string>; // when each page was published, by address
  kinds: string[]; // the kind the AI gave each question, in order
  calls: { model: string; status: number; ms: number }[];
};

export const RESULTS = "eval/results";
export const CACHE = "eval/cache";

export function save(folder: string, name: string, data: unknown) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(`${folder}/${name}.json`, JSON.stringify(data, null, 1));
}

export function load<T>(file: string): T | null {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null;
}

export function loadAll(label: string): Saved[] {
  const folder = `${RESULTS}/${label}`;
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => load<Saved>(`${folder}/${name}`)!);
}
