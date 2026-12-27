import { z } from "zod";
import { isOwnSite, namesCompany } from "./news";
import type { Source } from "./research";

/** The company section: a fixed list of facts, so the AI has to look for each one, and what we call them. */
export const COMPANY_FACTS = {
  about: "What it does",
  owner: "Owner",
  stage: "Stage",
  size: "Employees",
  customers: "Customers",
  competitors: "Main competitors",
  results: "Latest results",
} as const;

type FactName = keyof typeof COMPANY_FACTS;
export type Fact = { text: string; source: number };

const fact = (what: string) =>
  z.object({
    text: z.string().describe(`${what}. Empty if no source says it`),
    source: z.number().int().min(0).describe("Number of the one source that says all of this. 0 if none"),
  });

/** What the AI fills in. `checkFacts` then throws out everything its source doesn't back up. */
export const CompanySchema = z.object({
  // First, because the newest results also show what the parent is called today.
  results: fact("The newest financial results: whose they are, which quarter or year, then revenue and net profit or loss, in one sentence"),
  owner: fact("Only the name of the parent company today, with its old name if it changed, e.g. 'Meta (formerly Facebook)'. No parent: the founders or family who own it. Never a list of investors, and never the company's own legal name"),
  about: fact("What the company does, in 1-2 plain sentences"),
  stage: fact("How far along it is, e.g. 'Series B', 'Listed in Mumbai since 2021' or 'Bought by its parent in 2022'"),
  size: fact("How many employees, e.g. 'About 400'"),
  customers: fact("Who pays the company, in one sentence"),
  competitors: fact("Two to five direct rivals, only the names, separated by commas"),
});

type AiCompany = z.infer<typeof CompanySchema>;

/** Saved with the brief: only the facts that have a source. */
export type Company = Partial<Record<FactName, Fact>>;

/** Briefs made before facts had sources. */
export type OldCompany = { summary: string; customers: string; stage: string };

/** "₹7,167 crore in FY2026" -> 7167, 26 */
const numbersIn = (text: string) =>
  (text.replace(/FY ?20(?=\d\d\b)/gi, "FY").match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/,/g, ""))));

const wordsIn = (text: string) => text.replace(/['’]s\b/g, "").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Words that look like names only because they start a sentence. */
const NOT_NAMES = /^(the|a|an|its?|and|by|owned|founded|bought|acquired|formerly|parent|subsidiary|part|for|in)$/i;

/** Words with a capital letter, apart from the company's own name. "Q2" and "FY27" are checked as numbers instead. */
function namesIn(text: string, company: string, skipFirst: boolean): string[] {
  const own = new Set(wordsIn(company.toLowerCase()));
  const sentences = text.split(/[.!?]\s+/);
  return sentences.flatMap((s) => wordsIn(s).slice(skipFirst ? 1 : 0)).filter((w) => /^\p{Lu}[^\d]*$/u.test(w) && !NOT_NAMES.test(w) && !own.has(w.toLowerCase()));
}

/** Everything we know a source says. */
const sourceText = (s: Source) => `${s.title} ${s.snippet} ${s.date ?? ""}`;

/** What code can check: every number and name in the fact is really in the source. Gives null when all is well. */
function problemWith(source: Source, name: FactName, text: string, company: string): string | null {
  const said = sourceText(source);
  if (name === "results" && !source.date) return `source ${source.n} has no date`;
  if (name === "size" && !/employ|staff|workforce|headcount|team|people/i.test(said)) return `source ${source.n} isn't about employees`;
  if ((name === "results" || name === "size") && !numbersIn(text).length) return "there is no number in it";

  const numbers = new Set(numbersIn(said));
  const words = new Set(wordsIn(said.toLowerCase()));
  // Plain sentences may say "India" or "Shops". Their numbers still have to be right.
  const isSentence = name === "about" || name === "customers";
  const isList = name === "owner" || name === "competitors";
  const missing = [
    ...numbersIn(text).filter((n) => !numbers.has(n)),
    ...(isSentence ? [] : namesIn(text, company, !isList).filter((w) => !words.has(w.toLowerCase()))),
  ];
  return missing.length ? `source ${source.n} doesn't say ${missing.join(", ")}` : null;
}

/** An owner is a name: not "Private", not "IPO filed in 2026", and not everyone who ever invested. */
const isOwner = (text: string, company: string) =>
  namesIn(text, company, false).length > 0 &&
  !/\d{4}|;|\b(private|privately|public|publicly|listed|bootstrapped|independent|investors?|ipo)\b(?! (limited|ltd))/i.test(text) &&
  text.split(",").length <= 4;

/**
 * Pages without a date keep saying "owned by Zomato" long after Zomato became Eternal. So be suspicious of an owner
 * from an undated page when there are dated stories and none of them uses that name.
 */
function looksOld(owner: string, source: Source, sources: Source[], company: string): boolean {
  const dated = sources.filter((s) => s.date);
  const names = namesIn(owner, company, false).map((w) => w.toLowerCase());
  return !source.date && dated.length > 0 && !dated.some((s) => wordsIn(sourceText(s).toLowerCase()).some((w) => names.includes(w)));
}

const isEmpty = (text: string) => !text || /^(none|unknown|n\/a|not (found|known|available|disclosed))/i.test(text);

/**
 * Keeps a company fact only when its source backs it up. If the AI gave the wrong number, but another page about
 * this company has every name and number in the fact, that page is used instead. `problems` says what was left out
 * and why, so the AI can be asked to put it right.
 */
export function checkFacts(facts: AiCompany, sources: Source[], company: string): { checked: Company; problems: string[] } {
  const checked: Company = {};
  const problems: string[] = [];
  for (const name of Object.keys(COMPANY_FACTS) as FactName[]) {
    const { source: number } = facts[name];
    let text = facts[name].text.trim();
    if (isEmpty(text)) continue;
    if (name === "owner" && !isOwner(text, company)) {
      problems.push("company.owner: only the name of the parent or main owner, or empty if no source names one");
      continue;
    }
    const cited = sources.find((s) => s.n === number);

    // A list of rivals can lose one wrong name and still be useful.
    if (name === "competitors" && cited) {
      text = text.split(/,\s*(?:and\s+)?|\s+and\s+/).filter((rival) => rival && !problemWith(cited, name, rival, company)).join(", ");
      if (text) checked[name] = { text, source: cited.n };
      else problems.push(`company.competitors: source ${cited.n} doesn't name them`);
      continue;
    }

    const canCheck = numbersIn(text).length + namesIn(text, company, name !== "owner").length > 0;
    const others = canCheck ? sources.filter((s) => namesCompany(sourceText(s), company) || isOwnSite(s.url, company)) : [];
    const source = [...(cited ? [cited] : []), ...others].find((s) => !problemWith(s, name, text, company));
    if (source) checked[name] = { text, source: source.n };
    if (source && name === "owner" && looksOld(text, source, sources, company)) {
      problems.push(`company.owner: no dated source mentions "${text}". Check whether they show a newer owner or a new name`);
    }
    if (!source && number > 0) problems.push(`company.${name}: ${cited ? problemWith(cited, name, text, company) : `there is no source ${number}`}`);
  }
  return { checked, problems };
}

/**
 * When the AI's sentence about the results didn't survive the check, or there was no AI, use the headline of the
 * latest results story. It has to have an amount or a percentage in it.
 */
export function resultsHeadline(sources: Source[]): Pick<Company, "results"> {
  const story = sources.find((s) => s.kind === "results" && s.date && /\d\s?%|(₹|\bRs\.?|\bINR|\$)\s?\d|\d\s?(crore|cr|lakh|million|billion|mn|bn)\b/i.test(s.title));
  return story ? { results: { text: story.title.split(/ \| | [-–—] /)[0].trim(), source: story.n } } : {};
}

type Checked = ReturnType<typeof checkFacts>;

/** Correcting one fact can spoil another. So keep what was right the first time, unless the second try is better. */
export function bestFacts(first: Checked, second: Checked): Company {
  const best = { ...first.checked, ...second.checked };
  const ownerInDoubt = ({ problems }: Checked) => problems.some((p) => p.startsWith("company.owner"));
  if (first.checked.owner && ownerInDoubt(second) && !ownerInDoubt(first)) best.owner = first.checked.owner;
  return best;
}

/** The company section as lines to show, for new briefs and old ones. */
export function companyLines(company: Company | OldCompany): { label: string; text: string; source?: number }[] {
  if ("summary" in company) {
    return [
      { label: COMPANY_FACTS.about, text: company.summary },
      { label: COMPANY_FACTS.customers, text: company.customers },
      { label: "Size and stage", text: company.stage },
    ];
  }
  return (Object.keys(COMPANY_FACTS) as FactName[]).flatMap((name) => {
    const found = company[name];
    return found ? [{ label: COMPANY_FACTS[name], ...found }] : [];
  });
}
