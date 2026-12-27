import { scoreMatch } from "./match";
import type { DossierResult } from "./types";

/** A finished brief for a made-up company, so visitors can see the result without signing in. */
export const sampleResult: DossierResult = {
  id: null,
  company: "Acme Pay",
  jobTitle: "Software Engineering Intern",
  createdAt: "2026-12-27T09:00:00Z",
  notes: [],
  sources: [
    { n: 1, title: "About Acme Pay", url: "https://example.com/about", snippet: "Acme Pay has about 400 employees and has raised a Series B. It is owned by its founders, Asha Rao and Vikram Shah. Rivals include Bharat Till and Kirana Pay.", kind: "overview" },
    {
      n: 2,
      title: "Acme Pay opens an engineering office in Pune",
      url: "https://example.com/pune-office",
      snippet: "",
      kind: "news",
      date: "2026-12-02",
    },
    {
      n: 3,
      title: "Acme Pay lets shops refund QR payments",
      url: "https://example.com/qr-refunds",
      snippet: "",
      kind: "news",
      date: "2026-11-18",
    },
    {
      n: 4,
      title: "Acme Pay's revenue grows 40% in FY26",
      url: "https://example.com/results",
      snippet: "Acme Pay reported revenue of ₹120 crore in FY26, up 40%. Its loss narrowed to ₹18 crore, founder Asha Rao said.",
      kind: "results",
      date: "2026-10-09",
    },
  ],
  dossier: {
    company: {
      about: {
        text: "Acme Pay makes a payments app for small shops. Shop owners use it to take QR and card payments, send refunds and see the day's sales in one place.",
        source: 1,
      },
      owner: { text: "Its founders, Asha Rao and Vikram Shah", source: 1 },
      stage: { text: "Series B", source: 1 },
      size: { text: "About 400", source: 1 },
      customers: { text: "Small and medium shops, which pay a fee on each card payment.", source: 1 },
      competitors: { text: "Bharat Till, Kirana Pay", source: 1 },
      results: { text: "Revenue of ₹120 crore in FY26, up 40%, with a loss of ₹18 crore.", source: 4 },
    },
    news: [
      { headline: "Acme Pay opened an engineering office in Pune.", source: 2 },
      { headline: "Shops can now refund QR payments from the app.", source: 3 },
    ],
    role: "You would build features for the dashboard that shop owners use, mostly in React and Node. Expect to pick up small tickets, write tests for them and get your code reviewed by a senior engineer. Part of the job is fixing bugs that the support team passes on.",
    questions: [
      "A shop owner taps Refund twice by accident. How would you make sure the customer is only paid back once?",
      "Your resume mentions a React expense tracker. How did you manage its state, and what would you change now?",
      "Tell me about a bug that took you a long time to find.",
      "What happens between a customer scanning a QR code and the shop seeing the payment?",
      "The sales page takes eight seconds to load for one shop. How would you find out why?",
      "You have one hour to test a new refund button. What do you test first?",
      "Tell me about a time a code review changed your mind.",
      "Shop owners say they can't find old refunds in the app. How would you work out what to fix?",
    ],
    eligibility: ["Final-year students", "Three months in Pune"],
    match: scoreMatch([
      { requirement: "React", proof: "Built an expense tracker in React, used by 40 students", status: "met", gap: "" },
      { requirement: "Node", proof: "Small Node API for a college project", status: "partly", gap: "Has only used Node in small projects" },
      { requirement: "SQL", proof: "Designed the Postgres tables and wrote the reports", status: "met", gap: "" },
      { requirement: "Write tests", proof: "Wrote 60 tests with Vitest", status: "met", gap: "" },
      { requirement: "Fix bugs from support", proof: "Fixed 12 bugs reported by users", status: "partly", gap: "Hasn't fixed bugs in a live product" },
      { requirement: "Payments", proof: "", status: "missing", gap: "No experience with payments" },
    ]),
    askThem: [
      "What would a good first month look like for an intern?",
      "How do you test changes that move real money?",
      "What do shop owners complain about most right now?",
    ],
  },
};
