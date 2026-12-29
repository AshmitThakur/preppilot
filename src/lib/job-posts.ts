import { z } from "zod";
import { isSocial, namesCompany } from "./news";

/** Looks for the real job post, for people who only know the company and the role. */
export type JobPost = { title: string; url: string; site: string; date: string | null; text: string };

type Page = { title: string; url: string; raw_content?: string | null };

const MAX_POSTS = 3;
const MAX_TEXT = 8000;
const MIN_TEXT = 500; // less than this is a teaser and not a job description

/** The search prefers these, but a company's own careers page may appear too. */
export const JOB_SITES = [
  "linkedin.com", "naukri.com", "internshala.com", "instahyre.com", "foundit.in", "cutshort.io", "wellfound.com", "hirist.tech",
  "iimjobs.com", "indeed.com", "apna.co", "builtin.com", "greenhouse.io", "lever.co", "ashbyhq.com", "myworkdayjobs.com",
  "smartrecruiters.com", "workable.com",
];

const CLOSED = /no longer (accepting|available|works|open)|has been filled|(position|job|role|vacancy) (is |has |was )?(been )?(closed|expired|filled)|applications? (are |is )?(now )?closed|stopped taking applications/i;
const NOT_A_POST = /salar(y|ies)|interview (questions|guide|process|experience)|how to|\bguide\b|\d[\d,]*\+? .{0,40}(jobs|vacancies|openings)|\b(jobs|vacancies|careers) (in|and|at|-)\b|\bjobs$/i;
/** Below this line, pages list other jobs. */
const OTHER_JOBS = /\n\s*(similar jobs|people also viewed|more jobs like this|related jobs|jobs you may|recommended jobs|other jobs)[\s\S]*$/i;

const LEVEL = /^(intern|internship|trainee|fresher|junior|senior|lead|associate|staff|principal|i|ii|iii|\d+)$/;
const GENERIC = /^(engineer|developer|manager|executive|analyst|specialist|officer|and|of|the|for)$/;
const squash = (text: string) => text.toLowerCase().replace(/\bsde\b/g, "software engineer").replace(/[^\p{L}\p{N}]+/gu, "");

/** "Frontend Engineer Intern" fits "Front-end Developer", but not "Lead Software Engineer". */
function fitsRole(title: string, role: string): boolean {
  const words = role.toLowerCase().replace(/\bsde\b/g, "software engineer").replace(/front[- ]end/g, "frontend").replace(/back[- ]end/g, "backend").match(/[\p{L}\p{N}]+/gu) ?? [];
  const named = words.filter((w) => !LEVEL.test(w));
  const special = named.filter((w) => !GENERIC.test(w));
  const wanted = special.length ? special : named;
  const have = squash(title);
  return wanted.length > 0 && wanted.filter((w) => have.includes(w)).length > wanted.length / 2;
}

/** The date the way the page gives it: "21 Dec 2026" or "2 days ago". Null when it doesn't say. */
export function postedDate(text: string): string | null {
  const top = text.slice(0, 2500);
  return /posted(?: on)?:?\s+(\d{1,2} [a-z]{3,9},? \d{4})/i.exec(top)?.[1] ?? /\b(\d+\+? (?:hour|day|week|month)s? ago)\b/i.exec(top)?.[1] ?? null;
}

/** The pages that really are one open job, at this company, for this role. */
export function pickJobPosts(pages: Page[], company: string, role: string): JobPost[] {
  const isIntern = (text: string) => /\b(intern|internship|trainee)\b/i.test(text);
  return pages
    .flatMap((page): JobPost[] => {
      if (!URL.canParse(page.url) || !/^https?:$/.test(new URL(page.url).protocol)) return [];
      const { hostname, pathname } = new URL(page.url);
      const isPost = !/\/(posts?|pulse|blogs?|articles?)\//i.test(pathname);
      const isJobSite = !isSocial(page.url) || /linkedin\.com$/.test(hostname);
      const raw = page.raw_content ?? "";
      const text = raw.replace(OTHER_JOBS, "").replace(/^.*\[\[.*$/gm, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_TEXT);
      const date = postedDate(text);
      const isOld = /^([4-9]|\d{2,})\+? months? ago/i.test(date ?? "");
      if (!isPost || !isJobSite || NOT_A_POST.test(page.title) || CLOSED.test(raw) || isOld || text.length < MIN_TEXT) return [];
      if (!namesCompany(page.title, company) || !fitsRole(page.title, role)) return [];
      return [{ title: page.title.trim(), url: page.url, site: hostname.replace(/^www\./, ""), date, text }];
    })
    .sort((a, b) => Number(isIntern(b.title) === isIntern(role)) - Number(isIntern(a.title) === isIntern(role)))
    .slice(0, MAX_POSTS);
}

/** What the browser sends to /api/job-post. */
export const JobPostRequestSchema = z.object({
  company: z.string().trim().min(2, "Enter the company name.").max(120, "Keep the company name under 120 characters."),
  role: z.string().trim().min(2, "Enter the role.").max(120, "Keep the role under 120 characters."),
});
