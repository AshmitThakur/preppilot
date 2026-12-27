import { describe, expect, it } from "vitest";
import { pickJobPosts, postedDate } from "./job-posts";

const body = "What you will do: build dashboards for the stores team. ".repeat(12);
const page = (title: string, url: string, raw_content = body) => ({ title, url, raw_content });
const picked = (role: string, ...pages: ReturnType<typeof page>[]) => pickJobPosts(pages, "Blinkit", role).map((p) => p.title);
const JOB = "https://in.linkedin.com/jobs/view/data-analyst-at-blinkit-1";

describe("finding the job post", () => {
  it("keeps one open job at this company, with its link, date and text", () => {
    const [post] = pickJobPosts([page("Data Analyst at Blinkit", JOB, `Data Analyst\nPosted 21 Dec 2026\n${body}\nSimilar jobs\nChef at Zepto`)], "Blinkit", "Data Analyst");
    expect(post).toMatchObject({ title: "Data Analyst at Blinkit", url: JOB, site: "in.linkedin.com", date: "21 Dec 2026" });
    expect(post.text).toContain("build dashboards");
    expect(post.text).not.toContain("Chef at Zepto");
  });

  it.each([
    ["another company", page("Data Analyst at Zepto", JOB)],
    ["another role", page("Store Manager at Blinkit", JOB)],
    ["a list of jobs", page("25 Blinkit Data Analyst Job Vacancies", "https://in.indeed.com/q-blinkit-jobs.html")],
    ["an interview guide", page("Blinkit Data Analyst Interview Questions", "https://dataford.io/blinkit")],
    ["a social post", page("Blinkit is hiring a Data Analyst", "https://www.linkedin.com/posts/somebody-1")],
    ["a video", page("Blinkit Data Analyst", "https://www.youtube.com/watch?v=1")],
    ["a closed job", page("Data Analyst at Blinkit", JOB, `${body} No longer accepting applications`)],
    ["an old job", page("Data Analyst at Blinkit", JOB, `7 months ago ${body}`)],
    ["a page with hardly any text", page("Data Analyst at Blinkit", JOB, "Apply now")],
    ["a link that isn't a web page", page("Data Analyst at Blinkit", "javascript:alert(1)")],
  ])("leaves out %s", (_name, wrong) => expect(picked("Data Analyst", wrong)).toEqual([]));

  it("puts internships first for an intern, and only then other levels", () => {
    expect(picked("Frontend Engineer Intern", page("Front-end Developer at Blinkit", JOB), page("Frontend Intern - Blinkit", `${JOB}2`), page("Lead Software Engineer - Blinkit", `${JOB}3`))).toEqual([
      "Frontend Intern - Blinkit",
      "Front-end Developer at Blinkit",
    ]);
  });

  it("only gives a date the page gives", () => {
    expect(postedDate("Bengaluru, India 2 days ago Over 200 applicants")).toBe("2 days ago");
    expect(postedDate("Apply before you go")).toBeNull();
  });
});
