import type { Company, OldCompany } from "./company";
import { plainName } from "./news";

/**
 * Company logos. We only ask for one when we're sure which website is the company's own, because a wrong logo is
 * worse than none: "Titan" makes watches in India, but titan.com belongs to somebody else. Not sure means a code.
 */

const LEGAL = new Set(["pvt", "private", "ltd", "limited", "inc", "llp", "corp", "corporation"]);
const SMALL = new Set(["and", "of", "the", "for"]);
const letters = new Intl.Segmenter("en", { granularity: "grapheme" }); // keeps Hindi letters and their signs together

/** Codes nobody wants on their boarding pass. Nagarro and Shutterstock would get two of them. */
const RUDE = new Set(["ASS", "CNT", "CUM", "DCK", "FAG", "FCK", "FKU", "KKK", "NGR", "NZI", "PSS", "SEX", "SHT", "SLT", "TIT", "WTF"]);

/** Three letters for a company, like an airport: Swiggy is SWG and Tata Consultancy Services is TCS. */
export function airportCode(company: string): string {
  const words = (company.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((word) => !LEGAL.has(word));
  const big = words.filter((word) => !SMALL.has(word)); // State Bank of India is SBI, but Bank of America is BOA
  const split = (big.length > 2 ? big : words).map((word) => [...letters.segment(word)].map((g) => g.segment));
  const all = split.flat();
  // In one word, the letters after the first that you'd say out loud: not the vowels, and "gg" only once.
  const said = (word: string[]) => word.filter((letter, i) => i === 0 || (letter !== word[i - 1] && !/[aeiou]/.test(letter)));

  let code = all.slice(0, 3);
  if (split.length > 2) code = split.slice(0, 3).map((word) => word[0]);
  else if (split.length === 2) code = [...said(split[0]).slice(0, 2), split[1][0]];
  else if (split.length === 1 && said(split[0]).length > 2) code = said(split[0]).slice(0, 3);

  const text = code.join("").toUpperCase();
  if (!RUDE.has(text)) return text;
  const start = all.slice(0, 3).join("").toUpperCase();
  return RUDE.has(start) ? start[0] : start;
}

/** newsroom.cred.club -> cred.club, and www.titan.co.in -> titan.co.in */
function mainPart(host: string): string {
  const parts = host.toLowerCase().split(".");
  const isTwoPart = parts.length > 2 && /^(co|com|net|org|ac|edu|gov)$/.test(parts.at(-2)!) && parts.at(-1)!.length === 2;
  return parts.slice(isTwoPart ? -3 : -2).join(".");
}

/** The websites whose main part is the company's name. postman.github.io isn't one, because it belongs to GitHub. */
function namedAfter(hosts: string[], company: string): string[] {
  const name = plainName(company).replace(/ /g, "");
  const sites = hosts.map(mainPart).filter((site) => {
    const label = site.split(".")[0].replace(/-/g, "");
    return name && (label === name || label === `${name}company`);
  });
  return [...new Set(sites)];
}

/** Web and email addresses somebody wrote on purpose. "Join Slice.It is fun" has no address in it. */
const hostsIn = (text: string) => [...text.matchAll(/(?:https?:\/\/|\bwww\.|@)((?:[a-z0-9-]+\.)+[a-z]{2,})/gi)].map((found) => found[1]);

type Brief = {
  company: string;
  post?: string | null;
  sources?: { n: number; url: string }[];
  facts?: Company | OldCompany | null;
  news?: { source: number }[] | null;
};

/**
 * The company's own website, or null when we can't be sure. Having the right name isn't enough. The address must also
 * be in the job post, or be a page that this brief quotes. If two websites have the name, one is somebody else's.
 */
export function companySite({ company, post, sources = [], facts, news }: Brief): string | null {
  const inPost = namedAfter(hostsIn(post ?? ""), company);
  if (inPost.length) return inPost.length === 1 ? inPost[0] : null;

  const quoted = new Set([...Object.values(facts ?? {}).map((fact) => (fact && typeof fact === "object" ? fact.source : 0)), ...(news ?? []).map((item) => item.source)]);
  const found = sources.filter((s) => URL.canParse(s.url)).map((s) => ({ n: s.n, host: new URL(s.url).hostname }));
  const [site, another] = namedAfter(found.map((s) => s.host), company);
  const isQuoted = found.some((s) => quoted.has(s.n) && mainPart(s.host) === site);
  return site && !another && isQuoted ? site : null;
}

/** Safe to show: Logo.dev calls it a publishable key, and it can be limited to our own address. */
const KEY = process.env.NEXT_PUBLIC_LOGO_DEV_KEY;

/**
 * Where the logo is. Both 404s mean "say so when there isn't one": without them, Logo.dev makes up a picture, or
 * follows a website that has moved and sends the logo of whoever owns it now.
 */
export const logoUrl = (site: string, key = KEY): string | null =>
  key ? `https://img.logo.dev/${site}?${new URLSearchParams({ token: key, size: "64", retina: "true", format: "webp", fallback: "404", redirect: "404" })}` : null;
