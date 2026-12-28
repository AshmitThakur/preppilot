import { describe, expect, it } from "vitest";
import { checkDescription, hasFewDetails, isJobPost, isNothing, isShort, roleInTheirWords, wasMentioned } from "./describe";
import { JOBS } from "../../eval/jobs";
import { buildDescribePrompt, buildPrompt } from "./prompt";

const nobody = { said: "", name: "", maybe: "" };

describe("what they said about the job", () => {
  it("understands Hinglish, in clear English", () => {
    const text = "Mera Blinkit mein data analyst ka interview hai, SQL aur Excel aana chahiye, do saal ka experience";
    const { description, problems } = checkDescription(
      {
        company: { said: "Blinkit", name: "Blinkit", maybe: "" },
        role: { said: "data analyst", title: "Data Analyst" },
        details: [
          { said: "SQL aur Excel aana chahiye", text: "SQL and Excel" },
          { said: "do saal ka experience", text: "Two years of experience" },
        ],
      },
      text,
    );
    expect(problems).toEqual([]);
    expect(description).toEqual({ company: "Blinkit", heard: "Blinkit", maybe: "", role: "Data Analyst", details: ["SQL and Excel", "Two years of experience"] });
  });

  it("understands Hindi letters, and shows how the company sounded", () => {
    const { description } = checkDescription(
      { company: { said: "रेज़रपे", name: "Razorpay", maybe: "" }, role: { said: "बैकएंड इंटर्न", title: "Backend Intern" }, details: [{ said: "नोड जेएस", text: "Node.js" }] },
      "मेरा रेज़रपे में बैकएंड इंटर्न का इंटरव्यू है। नोड जेएस चाहिए।",
    );
    expect(description).toMatchObject({ company: "Razorpay", heard: "रेज़रपे", role: "Backend Intern", details: ["Node.js"] });
  });

  it.each([
    ["the AI says what it may be", { said: "bling kit", name: "bling kit", maybe: "Blinkit" }],
    ["the AI already changed it", { said: "bling kit", name: "Blinkit", maybe: "" }],
  ])("never changes a misheard company by itself when %s", (_name, company) => {
    const { description } = checkDescription({ company, role: { said: "", title: "" }, details: [] }, "interview at bling kit");
    expect(description).toMatchObject({ company: "bling kit", heard: "bling kit", maybe: "Blinkit" });
  });

  it("leaves out a requirement they never mentioned, and tells the AI", () => {
    const { description, problems } = checkDescription(
      { company: nobody, role: { said: "software engineer", title: "Software Engineer" }, details: [{ said: "React", text: "React" }, { said: "strong Python skills", text: "Python" }] },
      "software engineer, they want React",
    );
    expect(description.details).toEqual(["React"]);
    expect(problems).toEqual([expect.stringContaining('details.1.said: "strong Python skills" isn\'t what they said')]);
  });

  it("leaves the company and role empty when they didn't say them", () => {
    const { description } = checkDescription({ company: { said: "", name: "Google", maybe: "" }, role: { said: "", title: "Engineer" }, details: [] }, "I have an interview");
    expect(description).toMatchObject({ company: "", role: "" });
    expect(isNothing(description)).toBe(true);
  });

  it("offers to find the post when there are few details", () => {
    expect(hasFewDetails(["SQL", "Excel"])).toBe(true);
    expect(hasFewDetails(["SQL", "Excel", "Dashboards", "Two years"])).toBe(false);
  });
});

it("tells a short description from a real job post", () => {
  expect(isShort("Role: Data Analyst\n- SQL and Excel")).toBe(true);
  expect(JOBS.filter((job) => isShort(job.text))).toEqual([]);
});

it("puts their words in the prompt, and asks for no extra requirements", () => {
  expect(buildDescribePrompt("SQL aana chahiye")).toContain("SQL aana chahiye");
  const prompt = (short: boolean) => buildPrompt({ company: "Acme", jobDescription: "Role: Analyst", resumeText: "SQL", sources: [], short });
  expect(prompt(true)).toContain("and no others");
  expect(prompt(true)).not.toContain("6 to 8 things");
  expect(prompt(false)).toContain("6 to 8 things");
});

describe("a requirement they mentioned", () => {
  const told = "Role: Backend Developer\n- Must know SQL and Excel\n- Test the payment screens";

  it("is kept in other words, but a common word isn't enough", () => {
    expect(wasMentioned("Good knowledge of SQL", told)).toBe(true);
    expect(wasMentioned("Testing", told)).toBe(true);
    expect(wasMentioned("Must know Python", told)).toBe(false);
    expect(wasMentioned("Backend development", told)).toBe(false); // only the title says so
  });

  it("leaves a longer job description to the AI", () => {
    expect(roleInTheirWords(told)).toBe("Backend Developer. What you told us: Must know SQL and Excel; Test the payment screens.");
    expect(roleInTheirWords(JOBS[0].text)).toBeNull();
  });
});

it("keeps a pasted job post as it is, but never takes speech for one", () => {
  expect(isJobPost(JOBS[0].text, false)).toBe(true);
  expect(isJobPost(JOBS[0].text, true)).toBe(false);
  expect(isJobPost("Data analyst interview at Blinkit, they want SQL and Excel", false)).toBe(false);
});
